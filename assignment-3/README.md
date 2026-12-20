# BloodLink — Blood Donation Campaign Scheduler (MERN Stack)

**CS 344 | Web Engineering | Fall 2026 — Assignment 3 (Full-Stack MERN Application)**  
**Project #21:** Blood Donation Campaign Scheduler  
**Student:** Huzaifa Sohail (`hsohail.bese24seecs@seecs.edu.pk`)  
**Department:** SEECS, NUST

---

## 1. Overview & Continuity from Assignments 1 & 2

**BloodLink (Assignment 3)** extends the same Blood Donation Campaign Scheduler from Assignment 1 (client-side HTML/CSS/JS) and Assignment 2 (PHP 8.5 + PDO/SQLite + Fetch) onto a **MongoDB + Express + React + Node.js (MERN)** architecture while preserving the original crimson/off-white visual identity, core records, and scheduling conflict checks.

### What Was Added in Assignment 3
1. **React 19 + Vite Frontend (`client/`):**
   - Reusable components (`Navbar`, `HeroBanner`, `AnalyticsSummary`, `CampaignFilters`, `CampaignCard`, `CampaignModal`, `CampaignDetailModal`, `DonorRegisterModal`, `MyRegistrationsPanel`, `AuthModal`).
   - Explicit **loading**, **empty**, **success**, and **error** states.
   - Responsive mobile (`<=640px`), tablet (`<=1024px`), and desktop (`>1024px`) layouts.
2. **Express REST API + MongoDB/Mongoose (`server/`):**
   - Documented REST endpoints with Mongoose schema validation, scheduling conflict detection (`409 Conflict`), and proper HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`).
   - `bcryptjs` password hashing and `jsonwebtoken` (JWT) authentication.
   - Secrets kept in `.env` (excluded from Git via `.gitignore`, with `.env.example` provided).
3. **Role-Aware Access Control (`admin`, `organizer`, `donor`):**
   - `admin`: Can create, edit, and delete **any** campaign and cancel any registration.
   - `organizer`: Can create campaigns and edit/delete **only** campaigns they own (`ownerId === req.user.id`, returning `403 Forbidden` otherwise).
   - `donor`: Can register for eligible campaigns, view their own registrations, and cancel their own registrations (`403 Forbidden` if attempting to create/edit/delete campaigns).
4. **New Features Beyond Assignment 2:**
   - **Blood Group Demand & Capacity Analytics (`GET /api/campaigns/analytics/summary`):** Interactive dashboard showing upcoming/full/completed counts, total capacity fill rate, and per-blood-group demand bars that filter the campaign list on click.
   - **Donor Portal & Self-Service Registration Cancellation (`GET /api/registrations/mine`, `DELETE /api/registrations/:id`):** Signed-in donors can view their confirmed appointments and cancel them, atomically freeing up campaign slots.

---

## 2. PHP / SQLite Data Model → MongoDB Collections Mapping

| Assignment 2 (SQLite / PHP PDO) | Assignment 3 (MongoDB / Mongoose) | Key Structural Changes |
| :--- | :--- | :--- |
| `users` table (`id`, `name`, `email`, `password_hash`, `role`, `created_at`) | `users` collection (`User` model) | Auto-increment `id` replaced by MongoDB `ObjectId` (`_id`); added `donor` role alongside `organizer` and `admin`, plus optional `bloodGroup` and `phone` fields. |
| `campaigns` table (`id TEXT`, `owner_id`, `required_blood_groups TEXT JSON`, ...) | `campaigns` collection (`Campaign` model) | `id` (`CAM-001`) preserved as `code` alongside `_id`; `ownerId` references `User`; `requiredBloodGroups` stored natively as a MongoDB `[String]` array instead of a JSON-encoded string. |
| `donors` + `registrations` tables (separate tables joined by `donor_id`) | `registrations` collection (`Registration` model) | Embedded donor snapshot (`donorName`, `donorEmail`, `donorPhone`, `bloodGroup`) directly into each `Registration` document with optional `userId` (`ObjectId` ref `User`) and `campaignId` (`ObjectId` ref `Campaign`), eliminating extra joins while enforcing a partial unique index on `{ campaignId, donorEmail }` for `Confirmed` status. |

---

## 3. Project Structure

```text
assignment-3/
├── .gitignore
├── package.json
├── README.md
├── client/                     # React + Vite frontend
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── api/client.js       # Fetch wrapper + Bearer JWT handling
│       ├── styles/bloodlink.css
│       ├── components/         # Reusable UI components & modals
│       ├── App.jsx
│       └── main.jsx
└── server/                     # Express + Mongoose REST API
    ├── .env.example
    ├── package.json
    ├── src/
    │   ├── config/db.js        # MongoDB / mongodb-memory-server connector
    │   ├── middleware/auth.js  # JWT verification & role guards
    │   ├── models/             # User, Campaign, Registration schemas
    │   ├── routes/             # auth.js, campaigns.js, registrations.js
    │   ├── app.js              # Express app factory
    │   ├── index.js            # Server entrypoint
    │   └── seed.js             # Idempotent seed script (4 users, 8 campaigns, 4 registrations)
    └── tests/
        └── api.test.js         # Automated CRUD, validation & authorization tests
```

---

## 4. Setup & Run Instructions

### Prerequisites
- **Node.js 20+** and **npm 10+**
- **MongoDB** (optional: `USE_MEMORY_DB=true` is enabled by default in `.env.example` so the app and tests run out-of-the-box with `mongodb-memory-server`; set `USE_MEMORY_DB=false` and provide `MONGO_URI` for a local or Atlas MongoDB instance).

### Step 1: Install Dependencies
```bash
cd assignment-3
npm run install:all
```

### Step 2: Configure Environment
```bash
cp server/.env.example server/.env
```
Edit `server/.env` if connecting to an external MongoDB instance (`USE_MEMORY_DB=false` and `MONGO_URI=...`).

### Step 3: Start Backend & Frontend
Open two terminals inside `assignment-3/`:
```bash
# Terminal 1 — Express API (http://localhost:5000)
npm run dev:server

# Terminal 2 — React Client (http://localhost:5173)
npm run dev:client
```

### Step 4: Run Automated Tests
```bash
npm test
```

---

## 5. Seeded Demo Accounts

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@bloodlink.pk` | `Admin123!` | Manage any campaign & cancel any registration |
| **Organizer** | `organizer@bloodlink.pk` | `Organizer123!` | Create campaigns; edit/delete `CAM-001`..`CAM-006` |
| **Partner Organizer** | `partner@bloodlink.pk` | `Partner123!` | Create campaigns; edit/delete `CAM-007`..`CAM-008` |
| **Donor** | `donor@bloodlink.pk` | `Donor123!` | Register for campaigns & manage own registrations |

---

## 6. REST API Endpoints

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check & DB mode |
| `POST` | `/api/auth/register` | Public | Register `donor` or `organizer` account (`201`) |
| `POST` | `/api/auth/login` | Public | Sign in and receive JWT (`200` / `401`) |
| `GET` | `/api/auth/me` | Optional JWT | Get current authenticated user |
| `GET` | `/api/campaigns` | Public | List/search/filter/sort campaigns |
| `GET` | `/api/campaigns/analytics/summary` | Public | Blood group demand & capacity summary |
| `GET` | `/api/campaigns/:id` | Public | Campaign details + confirmed donor roster |
| `POST` | `/api/campaigns` | `organizer`, `admin` | Create campaign with conflict check (`201` / `409`) |
| `PUT` | `/api/campaigns/:id` | Owner or `admin` | Update campaign (`200` / `403`) |
| `DELETE` | `/api/campaigns/:id` | Owner or `admin` | Delete campaign (`200` / `403`) |
| `GET` | `/api/registrations/mine` | Authenticated | List current user's confirmed registrations |
| `POST` | `/api/registrations` | Public / Auth | Register donor with capacity & blood-group check (`201`) |
| `DELETE` | `/api/registrations/:id` | Owner / Campaign Owner / `admin` | Cancel registration & free slot (`200` / `403`) |

---

## 7. AI Assistance & Attribution
- Built as the MERN continuation of Assignment 1 & 2 (`BloodLink`).
- Visual palette and typography (`Playfair Display`, `Plus Jakarta Sans`, `#8B1A1A` crimson theme) carried forward from Assignment 1/2.
- AI coding assistance was used to scaffold the Express/Mongoose API, React components, and automated `node:test` + `supertest` suite.
