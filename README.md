# DressMeAI

Web app full-stack para gestionar tu closet y generar outfits con IA local.

## Stack

- Frontend: React + Vite + TailwindCSS + shadcn/ui
- Backend: FastAPI (Python)
- IA local: Ollama (`llama3.2-vision:11b` y `llama3.2`)
- Base de datos: SQLite + SQLAlchemy
- Imágenes: `backend/images/`

## Estructura

```text
DressMeAI/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── ollama_client.py
│   ├── requirements.txt
│   └── images/
└── frontend/
    ├── package.json
    └── src/
```

## Requisitos previos

- Python 3.10+
- Node.js 18+
- Ollama instalado

## 1) Instalar Ollama

Seguí las instrucciones oficiales:
[https://ollama.ai](https://ollama.ai)

## 2) Descargar modelos

```bash
ollama pull llama3.2-vision:11b
ollama pull llama3.2
```

## Levantar todo de una (recomendado)

Desde la raíz `DressMeAI/`:

```bash
npm run dev
```

Este comando:

- inicia `ollama serve` si no está corriendo
- levanta backend en `http://localhost:8000`
- levanta frontend en `http://localhost:5173`
- al presionar `Ctrl+C`, detiene todo

## Alternativa manual (paso a paso)

## 3) Iniciar Ollama local

```bash
ollama serve
```

Si ya lo tenés corriendo, podés omitir este paso.

## 4) Levantar backend

```bash
cd backend
pip install -r requirements.txt
python3 -m uvicorn main:app --reload
```

El backend queda disponible en `http://localhost:8000`.

## 5) Levantar frontend

```bash
cd frontend
npm install
npm run dev
```

El frontend queda disponible en `http://localhost:5173`.

## Endpoints principales

- `POST /api/clothes/upload`
- `GET /api/clothes`
- `DELETE /api/clothes/{id}`
- `GET /api/clothes/image/{filename}`
- `POST /api/outfit/generate`
- `GET /api/style-profile`
- `POST /api/style-profile/update`

## Notas

- El backend tiene CORS habilitado para `http://localhost:5173`.
- SQLite se crea automáticamente como `backend/dressmeai.db`.
- Las imágenes subidas se almacenan en `backend/images/`.
- Asegurate de tener Ollama corriendo en `http://localhost:11434`.
- Cada prenda tiene un tag térmico (`liviana`, `media`, `pesada`) editable desde `Mi Closet`; se usa para mejorar recomendaciones según clima.
