# Backend (Planned)

This directory is reserved for the future **Python FastAPI + SQLite + Gemini API** backend.

It is intentionally empty during the frontend-first review phase. Once the UI is approved, planned modules include:

- `main.py` — FastAPI app and CORS configuration
- `database.py` — SQLite connection and schema setup
- `models.py` — Customer, Transaction, and Payment models
- `services/ai_parser.py` — Gemini API integration for Hindi/Hinglish transaction extraction
- `routes/` — REST endpoints consumed by `frontend/`
