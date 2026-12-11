# Smart Dairy — Milk Collection & Farmer Management Web Application (MERN)

Complete Phase 1 MERN application built from the **Smart Dairy Project Planning Document**.

## Features Implemented
- **Role-Based Authentication & Security**:
  - **Admin (Dairy Owner)**: Username & password login (`bcrypt` + JWT).
  - **Farmer Portal**: Farmer Code + PIN login with 5-attempt lockout, owner-issued temporary PIN, forced PIN change on first login, and strict JWT isolation (a farmer can only ever view their own data).
- **Farmer Management**: Unique Farmer Code, mobile, village, active status, opening balance (due or advance) with date & remark, temporary PIN creation/reset.
- **Unified Fat + SNF Rate Chart**: Effective-from date versioning, exact Fat/SNF lookup (never guesses missing values), and rate snapshotting so future rate changes never alter historical collections.
- **Milk Collection**: Morning/Evening entries, duplicate-session confirmation warning, double-click idempotency protection, cancel-with-reason (never deletes; posts ledger reversal), and printable collection slip (`Parchi`).
- **10-Day Cycle Payments & Running Ledger**: Fixed `1–10`, `11–20`, `21–month end` cycles, quantity-weighted average Fat/SNF, partial payouts, overpayment auto-recorded as Advance, automatic advance adjustment, Cash/UPI/Bank modes, confirmation modal, and immutable ledger with adjustment entries.
- **Sudha Dairy Dispatch**: Morning/Evening dispatch records with collected vs dispatched comparison, automatic mismatch flagging, and verification workflow.
- **Reports, Export & Database Backup**: Daily, 10-day settlement, farmer due/advance, and dispatch reports with CSV/Excel export, print support, full JSON database backup/restore, and audit trail.

## Quick Start
1. Ensure MongoDB is running on `mongodb://127.0.0.1:27017` (replica set optional — automatically uses MongoDB transactions on replica sets and safe fallback on standalone local MongoDB).
2. Install dependencies:
   ```bash
   npm run install-all
   ```
3. Seed sample data:
   ```bash
   npm run seed
   ```
4. Run Backend (Port `5000`) & Frontend (Port `5173`) in two terminals:
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```
5. Run automated backend tests:
   ```bash
   npm test
   ```

## Seeded Demo Credentials
- **Admin**: Username `ADMIN` | Password `admin123`
- **Farmer (Active)**: Farmer Code `F012` | PIN `1234`
- **Farmer (First-Login PIN Change Test)**: Farmer Code `F002` | Temp PIN `1234`
