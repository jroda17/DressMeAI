import json
import os
import re
from typing import Any, Dict, Optional

import httpx
from fastapi import HTTPException

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
VISION_MODEL = "llama3.2-vision:11b"
OUTFIT_MODEL = "llama3.2"


def _extract_json_from_text(text: str) -> Dict[str, Any]:
    text = text.strip().strip("`")
    text = text.replace("json\n", "", 1) if text.lower().startswith("json\n") else text
    if text.startswith("{") and text.endswith("}"):
        return json.loads(text)

    match = re.search(r"\{.*\}", text, flags=re.DOTALL)
    if not match:
        raise ValueError("No se encontró un JSON válido en la respuesta de Ollama.")
    return json.loads(match.group(0))


def _extract_text_from_openai_payload(data: Dict[str, Any]) -> str:
    choices = data.get("choices", [])
    if not choices:
        return ""
    first = choices[0] or {}
    message = first.get("message", {}) if isinstance(first, dict) else {}
    return message.get("content", "") if isinstance(message, dict) else ""


async def generate_with_ollama(
    model: str,
    prompt: str,
    image_base64: Optional[str] = None,
) -> Dict[str, Any]:
    payload: Dict[str, Any] = {
        "model": model,
        "prompt": prompt,
        "stream": False,
        "format": "json",
    }
    if image_base64:
        payload["images"] = [image_base64]

    data: Dict[str, Any] = {}
    raw_response = ""

    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(f"{OLLAMA_BASE_URL}/api/generate", json=payload)
            content_type = response.headers.get("content-type", "")
            should_fallback_openai = (
                response.status_code == 404 and "application/json" not in content_type
            )
            if should_fallback_openai:
                openai_content = [{"type": "text", "text": prompt}]
                if image_base64:
                    openai_content.append(
                        {
                            "type": "image_url",
                            "image_url": {"url": f"data:image/jpeg;base64,{image_base64}"},
                        }
                    )
                openai_payload: Dict[str, Any] = {
                    "model": model,
                    "messages": [{"role": "user", "content": openai_content}],
                    "stream": False,
                }
                response = await client.post(
                    f"{OLLAMA_BASE_URL}/v1/chat/completions",
                    json=openai_payload,
                )
                response.raise_for_status()
                data = response.json()
                raw_response = _extract_text_from_openai_payload(data)
            else:
                response.raise_for_status()
                data = response.json()
                raw_response = data.get("response", "")
    except httpx.HTTPStatusError as exc:
        error_body = ""
        try:
            error_body = exc.response.text
        except Exception:
            error_body = ""
        raise HTTPException(
            status_code=502,
            detail=(
                f"Ollama respondió {exc.response.status_code} para el modelo '{model}'. "
                f"Detalle: {error_body or 'sin detalle'}"
            ),
        ) from exc
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=503,
            detail=f"No se pudo conectar con Ollama en {OLLAMA_BASE_URL}: {exc!s}",
        ) from exc

    if not raw_response:
        raise HTTPException(status_code=500, detail="Ollama devolvió una respuesta vacía.")

    try:
        return _extract_json_from_text(raw_response)
    except (ValueError, json.JSONDecodeError):
        # Retry once with a stricter prompt to reduce malformed outputs.
        retry_prompt = (
            f"{prompt}\n\n"
            "IMPORTANTE: Respondé únicamente con un objeto JSON válido, sin texto adicional."
        )
        retry_payload: Dict[str, Any] = {
            "model": model,
            "prompt": retry_prompt,
            "stream": False,
            "format": "json",
        }
        if image_base64:
            retry_payload["images"] = [image_base64]

        try:
            async with httpx.AsyncClient(timeout=120.0) as client:
                retry_response = await client.post(
                    f"{OLLAMA_BASE_URL}/api/generate",
                    json=retry_payload,
                )
                retry_response.raise_for_status()
                retry_data = retry_response.json()
                retry_raw_response = retry_data.get("response", "")
            return _extract_json_from_text(retry_raw_response)
        except (httpx.HTTPError, ValueError, json.JSONDecodeError) as exc:
            raise HTTPException(
                status_code=500,
                detail=f"Ollama devolvió JSON inválido: {exc}",
            ) from exc
