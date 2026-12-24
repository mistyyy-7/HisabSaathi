# HisabSaathi — Bolo. Hisaab ho gaya.

A voice-first bookkeeping web application designed for Indian small shopkeepers who manage daily sales and customer udhaar.

> **Current Status:** Phase 1 — Frontend UI Preview only.  
> Uses realistic **sample data** stored in memory (resets on page refresh).  
> Voice recognition, Gemini AI parsing, FastAPI backend, and SQLite database storage are **not implemented yet**.

## Project Structure

```text
HisabSaathi/
├── frontend/          # React + Vite + Tailwind CSS UI (ready to run)
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── components/    # Reusable UI components & navigation layout
│       ├── data/          # Sample shopkeeper, customer, and transaction data
│       ├── pages/         # Dashboard, Add Transaction, Confirmation, Customers, Reminders
│       ├── utils/         # INR currency formatting & WhatsApp draft templates
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
└── backend/           # Planned FastAPI + SQLite + Gemini API backend (placeholder)
```

## How to Run the Frontend

1. Open a terminal and go into the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open the local URL shown in the terminal (usually `http://localhost:5173`).

## Build for Production

```bash
cd frontend
npm run build
npm run preview
```

## Planned Next Phases

1. **Backend API:** Python FastAPI with CRUD endpoints for customers, transactions, and payments.
2. **Database:** SQLite persistence replacing in-memory sample data.
3. **AI & Voice:** Speech-to-text input + Gemini API extraction for Hindi/Hinglish statements.
4. **WhatsApp Draft Workflow:** Save reminder preferences and draft history (manual send only).
