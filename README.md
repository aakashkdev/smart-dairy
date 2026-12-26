# Smart Dairy Management System

Digital milk collection and farmer management platform built to replace a paper milk register.

## Live Demo & Credentials

- **Live URL:** https://smart-dairy-do5t.onrender.com
- **Repository:** https://github.com/aakashkdev/smart-dairy
- **Admin Login (`/admin/login`):** `demo@smartdairy.com` / `Demo@1234`
- **Farmer Login (`/farmer/login`):** `9999999991` / OTP `123456` *(requires `DEMO_MODE=true`)*

> **Note:** Hosted on Render's free tier — first load after inactivity may take **30–50 seconds** to wake up. All seeded data is **demo data** (pilot build; not yet deployed in production at a real dairy).

---

## Problem Statement

Rural milk collection centers commonly track daily morning/evening milk entries, Fat/SNF quality rates, 10-day settlements, partial payouts, advance balances, and dairy tanker dispatches in paper registers. Manual calculations are error-prone, settlements take hours, and farmers have no transparent way to view their running ledger.

**Smart Dairy** digitizes this entire workflow in a mobile-first web application with role-based separation between the Dairy Owner (Admin) and Farmers.

---

## Features

- **Fat + SNF Chart-Based Amount Calculation:** Exact Fat/SNF slab lookup (no guessing on missing slabs), integer-paise calculation, and rate-chart version snapshotting so historical entries never change when rates update.
- **Automatic Rate Chart Import:** Upload `.xlsx`, `.csv`, `.pdf`, or printed `.jpg`/`.png` rate charts (via `xlsx`, `pdf-parse`, and `tesseract.js`), preview diffs against the active chart, edit uncertain values, and approve with an effective date/time.
- **Milk Collection & Fast Entry Mode:** Sequential backend receipt numbers (`SD-YYYYMMDD-0001`), double-submit idempotency keys, duplicate-session confirmation, machine amount comparison, cancel-with-reason ledger reversal, and Print/WhatsApp/SMS slip sharing.
- **10-Day Settlement Cycles & Running Ledger:** Fixed `1–10`, `11–20`, and `21–month end` cycles, quantity-weighted average Fat/SNF, partial payouts, automatic advance recording/adjustment, and immutable ledger history.
- **OTP-Based Farmer Account Linking & Data Isolation:** Farmers register using an existing Farmer Code + stored mobile number verified by OTP (never sent to arbitrary numbers), with strict backend JWT `farmerId` isolation.
- **Sudha Dairy Dispatch Tracking:** Twice-daily dispatch entries with collected-vs-dispatched comparison and automatic mismatch flagging.
- **Rule-Based Quality Anomaly Alerts & Admin Insights:** 30-day active-entry Fat/SNF deviation warnings (neutral Hindi prompts) and live dashboard telemetry (7-day comparison, absent active farmers, top 5 pending dues, dispatch variance).
- **Hindi Voice Assistant (`hi-IN`):** Free browser Web Speech API + SpeechSynthesis assistant on the Farmer Dashboard with visible Mic/Audio ON/OFF controls and tap-to-ask fallback.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Recharts, Lucide Icons
- **Backend:** Node.js, Express.js, Mongoose, JWT, bcryptjs, Helmet, Multer
- **Database:** MongoDB (Replica Set transactions with standalone fallback)
- **File Parsing / OCR (Free & Open-Source):** `xlsx`, `pdf-parse`, `tesseract.js`
- **Testing:** Node.js built-in test runner (`node --test`) + Supertest

---

## Architecture

```mermaid
flowchart LR
  U["Farmer / Admin Browser (React + Vite)"] -->|HTTPS / JWT| API["Express.js REST API"]
  API -->|Auth, OTP & RBAC| MW["JWT + Role + RateLimit Middleware"]
  MW --> CTRL["Domain Routes (Collection, RateChart, Payment, Dispatch, Portal)"]
  CTRL -->|Mongoose / ACID Tx| DB[("MongoDB")]
  CTRL -->|xlsx / pdf-parse / tesseract.js| PARSER["Rate Chart Extractor"]
  U -->|Web Speech API hi-IN| VOICE["Browser SpeechRecognition & SpeechSynthesis"]
```

---

## Screenshots (Placeholders)

> Add screenshots captured from your running app into `docs/screenshots/` and update these paths:

1. **Landing & Try Demo Page** — `![Landing Page](docs/screenshots/landing-demo.png)`
   *Above-the-fold value proposition with instant Demo Admin and Demo Farmer entry.*
2. **Admin Dashboard & Command Insights** — `![Admin Dashboard](docs/screenshots/admin-dashboard.png)`
   *Daily litres, 10-day trend chart, absent farmers, top 5 pending dues, and dispatch variance.*
3. **Farmer Portal, Ledger & Hindi Voice Assistant** — `![Farmer Portal](docs/screenshots/farmer-portal.png)`
   *Mobile-first dashboard with 10-day payable, running ledger, and Hindi voice Q&A.*
4. **Fat/SNF Rate Chart & Auto-Import Preview** — `![Rate Chart](docs/screenshots/rate-chart.png)`
   *Excel/PDF/Image extraction preview, comparison vs active chart, and version history.*

---

## Local Setup

### 1. Prerequisites
- Node.js `v20+`
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas URI)

### 2. Environment Variables (`backend/.env`)
Copy [`backend/.env.example`](backend/.env.example) to `backend/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/smart_dairy
JWT_SECRET=change_this_to_a_strong_random_secret
JWT_EXPIRES_IN=12h
CLIENT_ORIGIN=http://localhost:5173
DEMO_MODE=true
```

### 3. Install, Seed & Run
```bash
# Install root, backend, and frontend dependencies
npm run install-all

# Seed demo database (creates demo@smartdairy.com & demo farmer 9999999991)
node scripts/seedDemo.js

# Terminal 1: Start Backend (http://localhost:5000)
npm run dev:backend

# Terminal 2: Start Frontend (http://localhost:5173)
npm run dev:frontend

# Run automated integration tests
npm test
```

---

## Deployment Notes (Render Free Tier)

- **Build Command:** `npm run build:render`
- **Start Command:** `npm start`
- **Health Check Path:** `/health` (and `/api/health`)
- **Cold Start:** On Render's free tier, instances spin down after 15 minutes of inactivity; **first load may take 30–50 seconds** to wake up. You can configure a free 5-minute UptimeRobot HTTP monitor against `https://smart-dairy-do5t.onrender.com/health` to reduce cold starts.

---

## Roadmap

- Multi-collection center support (branch-level isolation and reporting)
- Native formatted PDF & Excel (`.xlsx`) export for 10-day farmer settlement statements
- Automated thermal printer ESC/POS support for collection slips

---

## Author

**Aakash Kumar**
- GitHub: https://github.com/aakashkdev
- LinkedIn: https://linkedin.com/in/aakashkdev
- Live Demo: https://smart-dairy-do5t.onrender.com
