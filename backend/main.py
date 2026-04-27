import base64
import json
import os
import uuid
from pathlib import Path
from typing import Generator, Optional

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from database import Base, SessionLocal, engine
from models import ClothingItem, StyleProfile
from ollama_client import OUTFIT_MODEL, VISION_MODEL, generate_with_ollama
from schemas import (
    ClothingAnalysis,
    ClothingItemResponse,
    ClothingWarmthUpdateRequest,
    OutfitGenerateRequest,
    OutfitGenerateResponse,
    StyleProfileResponse,
    StyleProfileUpdateRequest,
)

BASE_DIR = Path(__file__).resolve().parent
IMAGES_DIR = BASE_DIR / "images"
IMAGES_DIR.mkdir(parents=True, exist_ok=True)

Base.metadata.create_all(bind=engine)


def _ensure_database_columns() -> None:
    # Lightweight migration for existing SQLite files created before `warmth`.
    with engine.begin() as connection:
        columns = connection.execute(text("PRAGMA table_info(clothing_items)")).fetchall()
        column_names = {row[1] for row in columns}
        if "warmth" not in column_names:
            connection.execute(
                text(
                    "ALTER TABLE clothing_items "
                    "ADD COLUMN warmth VARCHAR(20) NOT NULL DEFAULT 'media'"
                )
            )


_ensure_database_columns()

app = FastAPI(title="DressMeAI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

VALID_WARMTH = {"liviana", "media", "pesada"}
WARMTH_SCORES = {"liviana": 1, "media": 2, "pesada": 3}


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _ensure_style_profile(db: Session) -> StyleProfile:
    profile = db.get(StyleProfile, 1)
    if profile is None:
        profile = StyleProfile(id=1)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


def _to_image_base64(path: Path) -> str:
    with path.open("rb") as file:
        return base64.b64encode(file.read()).decode("utf-8")


def _normalize_warmth(value: Optional[str]) -> str:
    if not value:
        return "media"
    parsed = value.strip().lower()
    if parsed in {"liviano", "light"}:
        return "liviana"
    if parsed in {"medio"}:
        return "media"
    if parsed in {"pesado", "heavy"}:
        return "pesada"
    return parsed if parsed in VALID_WARMTH else "media"


def _desired_outerwear_warmth(weather: str) -> str:
    weather_text = (weather or "").lower()
    if any(term in weather_text for term in ("muy frio", "muy frío", "polar", "bajo cero", "helado")):
        return "pesada"
    if any(term in weather_text for term in ("fresco", "templado", "verano")):
        return "liviana"
    if _is_cold_weather(weather):
        return "media"
    return "liviana"


def _matches_category(item: ClothingItem, keywords: tuple[str, ...]) -> bool:
    searchable = " ".join(
        [
            (item.type or ""),
            (item.description or ""),
            " ".join(item.style_tags or []),
        ]
    ).lower()
    return any(keyword in searchable for keyword in keywords)


def _is_cold_weather(weather: str) -> bool:
    weather_text = (weather or "").lower()
    return any(
        keyword in weather_text
        for keyword in ("frio", "frío", "helado", "baja", "invierno", "cold")
    )


def _item_category(
    item: ClothingItem,
    upper_keywords: tuple[str, ...],
    lower_keywords: tuple[str, ...],
    footwear_keywords: tuple[str, ...],
    outerwear_keywords: tuple[str, ...],
    accessory_keywords: tuple[str, ...],
) -> str:
    if _matches_category(item, footwear_keywords):
        return "footwear"
    if _matches_category(item, outerwear_keywords):
        return "outerwear"
    if _matches_category(item, lower_keywords):
        return "lower"
    if _matches_category(item, upper_keywords):
        return "upper"
    if _matches_category(item, accessory_keywords):
        return "accessory"
    return "other"


def _complete_outfit_selection(
    selected_ids: list[int],
    clothes: list[ClothingItem],
    weather: str,
) -> list[int]:
    by_id = {item.id: item for item in clothes}
    completed = [item_id for item_id in selected_ids if item_id in by_id]
    selected_set = set(completed)

    upper_keywords = ("remera", "camisa", "blusa", "top", "buzo", "sweater", "sueter", "hoodie")
    lower_keywords = ("pantalon", "pantalón", "jean", "short", "falda", "vestido", "jogger")
    footwear_keywords = ("zapatillas", "zapatilla", "botas", "bota", "zapato", "mocasines", "sandalias")
    outerwear_keywords = ("campera", "chaqueta", "abrigo", "tapado", "piloto", "parka")
    accessory_keywords = ("accesorio", "gorra", "gorro", "bufanda", "cinturon", "cinturón", "bolso", "cartera")
    is_cold = _is_cold_weather(weather)
    desired_outerwear_warmth = _desired_outerwear_warmth(weather)

    category_caps = {
        "upper": 1,
        "lower": 1,
        "footwear": 1,
        "outerwear": 1 if is_cold else 1,
        "accessory": 1,
        "other": 1,
    }
    category_counts = {key: 0 for key in category_caps}

    # Limitar duplicados por categoría para evitar outfits desbalanceados.
    balanced_selected: list[int] = []
    for item_id in completed:
        item = by_id[item_id]
        category = _item_category(
            item,
            upper_keywords,
            lower_keywords,
            footwear_keywords,
            outerwear_keywords,
            accessory_keywords,
        )
        if category_counts[category] < category_caps[category]:
            balanced_selected.append(item_id)
            category_counts[category] += 1

    completed = balanced_selected
    selected_set = set(completed)

    def add_first_matching(
        keywords: tuple[str, ...],
        category: str,
        desired_warmth: Optional[str] = None,
    ) -> None:
        if category_counts[category] >= category_caps[category]:
            return
        selected_item: Optional[ClothingItem] = None
        selected_score: Optional[float] = None
        target_score = WARMTH_SCORES.get(desired_warmth or "", 2)

        for item in clothes:
            if item.id in selected_set:
                continue
            if _matches_category(item, keywords):
                warmth_score = WARMTH_SCORES.get(_normalize_warmth(getattr(item, "warmth", "media")), 2)
                score = abs(warmth_score - target_score)
                if selected_item is None or score < (selected_score or 99):
                    selected_item = item
                    selected_score = score

        if selected_item is not None:
            completed.append(selected_item.id)
            selected_set.add(selected_item.id)
            category_counts[category] += 1

    # Siempre intentar un outfit completo y balanceado.
    if not any(_matches_category(by_id[item_id], upper_keywords) for item_id in completed if item_id in by_id):
        add_first_matching(upper_keywords, "upper")
    if not any(_matches_category(by_id[item_id], lower_keywords) for item_id in completed if item_id in by_id):
        add_first_matching(lower_keywords, "lower")
    if not any(_matches_category(by_id[item_id], footwear_keywords) for item_id in completed if item_id in by_id):
        add_first_matching(footwear_keywords, "footwear")

    # Si hace frío, priorizar capa extra.
    if is_cold and not any(
        _matches_category(by_id[item_id], outerwear_keywords) for item_id in completed if item_id in by_id
    ):
        add_first_matching(outerwear_keywords, "outerwear", desired_outerwear_warmth)

    # Si todavía hay pocas piezas y existen accesorios, sumar uno.
    if len(completed) < 4:
        add_first_matching(accessory_keywords, "accessory")

    # Garantizar un mínimo razonable si hay inventario suficiente.
    target_min = 4 if len(clothes) >= 4 else len(clothes)
    if len(completed) < target_min:
        for category, keywords in (
            ("outerwear", outerwear_keywords),
            ("accessory", accessory_keywords),
        ):
            if len(completed) >= target_min:
                break
            if category == "outerwear":
                add_first_matching(keywords, category, desired_outerwear_warmth)
            else:
                add_first_matching(keywords, category)

        for item in clothes:
            if item.id not in selected_set:
                category = _item_category(
                    item,
                    upper_keywords,
                    lower_keywords,
                    footwear_keywords,
                    outerwear_keywords,
                    accessory_keywords,
                )
                if category_counts[category] >= category_caps[category]:
                    continue
                completed.append(item.id)
                selected_set.add(item.id)
                category_counts[category] += 1
            if len(completed) >= target_min:
                break

    return completed


@app.post("/api/clothes/upload", response_model=ClothingItemResponse)
async def upload_clothing(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> ClothingItemResponse:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Solo se permiten imágenes.")

    ext = os.path.splitext(file.filename or "")[1] or ".jpg"
    safe_filename = f"{uuid.uuid4().hex}{ext.lower()}"
    destination = IMAGES_DIR / safe_filename

    file_content = await file.read()
    destination.write_bytes(file_content)

    prompt = (
        "Analyze this clothing item and respond ONLY with a JSON object (no markdown) "
        "with these fields: type (string, in Spanish: remera/camisa/pantalón/jean/short/"
        "vestido/falda/campera/zapatillas/botas/etc), color (string, main color in Spanish), "
        "warmth (string in Spanish: liviana/media/pesada, based on thermal weight of the garment), "
        "style_tags (array of strings in Spanish, max 4 tags like: casual/formal/deportivo/"
        "elegante/urbano/vintage/etc), season (array: verano/invierno/otoño/primavera/todo), "
        "occasions (array in Spanish: salir a bailar/trabajo/cena/casual/deporte/cumpleaños/etc), "
        "description (one sentence in Spanish describing the item)"
    )

    try:
        parsed = await generate_with_ollama(
            model=VISION_MODEL,
            prompt=prompt,
            image_base64=_to_image_base64(destination),
        )
        analysis = ClothingAnalysis.model_validate(parsed)
    except Exception:
        destination.unlink(missing_ok=True)
        raise

    db_item = ClothingItem(
        filename=safe_filename,
        image_path=str(destination),
        type=analysis.type,
        color=analysis.color,
        warmth=_normalize_warmth(analysis.warmth),
        style_tags=analysis.style_tags,
        season=analysis.season,
        occasions=analysis.occasions,
        description=analysis.description,
    )
    db.add(db_item)
    db.commit()
    db.refresh(db_item)

    return db_item


@app.get("/api/clothes", response_model=list[ClothingItemResponse])
def list_clothes(db: Session = Depends(get_db)) -> list[ClothingItemResponse]:
    return db.query(ClothingItem).order_by(ClothingItem.created_at.desc()).all()


@app.patch("/api/clothes/{item_id}/warmth", response_model=ClothingItemResponse)
def update_clothing_warmth(
    item_id: int,
    payload: ClothingWarmthUpdateRequest,
    db: Session = Depends(get_db),
) -> ClothingItemResponse:
    item = db.get(ClothingItem, item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Prenda no encontrada.")

    warmth = _normalize_warmth(payload.warmth)
    if warmth not in VALID_WARMTH:
        raise HTTPException(
            status_code=400,
            detail="Warmth inválido. Valores permitidos: liviana, media, pesada.",
        )

    item.warmth = warmth
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@app.delete("/api/clothes/{item_id}")
def delete_clothing(item_id: int, db: Session = Depends(get_db)) -> dict:
    item = db.get(ClothingItem, item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Prenda no encontrada.")

    image_path = Path(item.image_path)
    db.delete(item)
    db.commit()

    if image_path.exists() and image_path.is_file():
        image_path.unlink(missing_ok=True)

    return {"message": "Prenda eliminada correctamente."}


@app.get("/api/clothes/image/{filename}")
def get_clothing_image(filename: str) -> FileResponse:
    path = IMAGES_DIR / filename
    if not path.exists() or not path.is_file():
        raise HTTPException(status_code=404, detail="Imagen no encontrada.")
    return FileResponse(path)


@app.post("/api/outfit/generate", response_model=OutfitGenerateResponse)
async def generate_outfit(
    payload: OutfitGenerateRequest,
    db: Session = Depends(get_db),
) -> OutfitGenerateResponse:
    style_profile = _ensure_style_profile(db)
    clothes = db.query(ClothingItem).order_by(ClothingItem.created_at.desc()).all()
    if not clothes:
        raise HTTPException(
            status_code=400,
            detail="No hay prendas cargadas para generar un outfit.",
        )

    style_profile_json = {
        "liked_styles": style_profile.liked_styles,
        "disliked_styles": style_profile.disliked_styles,
        "preferred_colors": style_profile.preferred_colors,
        "preferred_occasions": style_profile.preferred_occasions,
        "notes": style_profile.notes,
    }
    clothes_inventory_json = [
        {
            "id": item.id,
            "type": item.type,
            "color": item.color,
            "warmth": _normalize_warmth(item.warmth),
            "style_tags": item.style_tags,
            "season": item.season,
            "occasions": item.occasions,
            "description": item.description,
        }
        for item in clothes
    ]

    prompt = (
        "Sos un estilista personal experto.\n"
        f"Perfil de estilo del usuario: {json.dumps(style_profile_json, ensure_ascii=False)}\n"
        f"Inventario de ropa disponible (JSON): {json.dumps(clothes_inventory_json, ensure_ascii=False)}\n"
        f"Ocasión: {payload.occasion}\n"
        f"Clima/temperatura: {payload.weather}\n"
        f"Notas extra: {payload.extra_notes}\n\n"
        "Tu tarea: armá el mejor outfit posible usando SOLO prendas del inventario.\n"
        "Reglas de selección:\n"
        "- Intentá devolver entre 4 y 6 prendas si el inventario lo permite.\n"
        "- Incluí sí o sí parte superior, parte inferior y calzado cuando existan en el inventario.\n"
        "- Evitá repetir categorías base: no más de 1 parte superior, 1 parte inferior y 1 calzado por outfit.\n"
        "- Usá el campo warmth (liviana/media/pesada) para decidir peso térmico de cada prenda.\n"
        "- Si el clima indica frío, priorizá agregar abrigo/campera/capa extra con warmth media/pesada.\n"
        "- Si el clima es templado/fresco de verano, evitá abrigos pesados y priorizá warmth liviana/media.\n"
        "- Si existen accesorios útiles para la ocasión, agregá al menos uno (sin exagerar cantidad).\n"
        "Respondé ÚNICAMENTE con un JSON (sin markdown) con:\n"
        "- selected_ids: array de IDs de prendas seleccionadas\n"
        "- explanation: string en español explicando por qué funcionan juntas y son apropiadas para la ocasión\n"
        "- styling_tips: array de 2-3 tips cortos en español"
    )

    output = await generate_with_ollama(model=OUTFIT_MODEL, prompt=prompt)
    selected_ids = output.get("selected_ids", [])
    if not isinstance(selected_ids, list):
        raise HTTPException(status_code=500, detail="La respuesta de IA no incluye selected_ids válido.")

    valid_ids = {item.id for item in clothes}
    cleaned_ids = [item_id for item_id in selected_ids if isinstance(item_id, int) and item_id in valid_ids]
    cleaned_ids = _complete_outfit_selection(cleaned_ids, clothes, payload.weather)

    explanation = output.get("explanation", "")
    styling_tips = output.get("styling_tips", [])
    if not isinstance(styling_tips, list):
        styling_tips = []
    if not explanation:
        explanation = (
            "Seleccioné una combinación equilibrada según tu ocasión, clima y perfil de estilo, "
            "priorizando prendas compatibles de tu closet."
        )

    return OutfitGenerateResponse(
        selected_ids=cleaned_ids,
        explanation=str(explanation),
        styling_tips=[str(tip) for tip in styling_tips][:3],
    )


@app.get("/api/style-profile", response_model=StyleProfileResponse)
def get_style_profile(db: Session = Depends(get_db)) -> StyleProfileResponse:
    return _ensure_style_profile(db)


@app.post("/api/style-profile/update", response_model=StyleProfileResponse)
def update_style_profile(
    payload: StyleProfileUpdateRequest,
    db: Session = Depends(get_db),
) -> StyleProfileResponse:
    profile = _ensure_style_profile(db)

    if payload.liked_styles is not None:
        profile.liked_styles = payload.liked_styles
    if payload.disliked_styles is not None:
        profile.disliked_styles = payload.disliked_styles
    if payload.preferred_colors is not None:
        profile.preferred_colors = payload.preferred_colors
    if payload.preferred_occasions is not None:
        profile.preferred_occasions = payload.preferred_occasions
    if payload.notes is not None:
        profile.notes = payload.notes

    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


@app.get("/health")
async def health() -> dict:
    return {"status": "ok"}
