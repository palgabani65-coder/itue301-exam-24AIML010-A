# MediSlot — Clinic Appointment Booking System

Full-stack MERN clinic appointment booking platform built for **ITUE301 (SET B)** at CSPIT, CHARUSAT, enforcing distinct **Patient**, **Doctor**, and **Admin** roles across both the React frontend and Express/MongoDB backend.

## Folder Structure

- `backend/` — Express API (`/api/v1/`), Mongoose models (`User`, `Doctor`, `Appointment`), controllers, routes, middleware, `node-cache`, `EventEmitter` + reminder listener, and `seed.js`.
- `frontend/` — Vite + React SPA with `AuthContext`, `NavBar`, `ProtectedRoute`, reusable `AppointmentCard`, `LoginPage`, `BookAppointmentPage`, `MyAppointmentsPage`, lazy-loaded `DoctorPanel`, and `AdminPanel`.

## Environment Variables

Copy the example files (never commit real secrets):
- `backend/.env.example` → `backend/.env`:
  - `PORT` — API server port (default `5000`)
  - `MONGO_URI` — MongoDB connection string (e.g. `mongodb://127.0.0.1:27017/medislot`)
  - `JWT_SECRET` — Secret key used to sign 1-hour JWT tokens
- `frontend/.env.example` → `frontend/.env`:
  - `VITE_API_URL` — Backend API base URL (e.g. `http://localhost:5000/api/v1`)

## Setup & Run Locally

1. **Backend**
   ```bash
   cd backend
   npm install
   npm run seed   # Seeds 4 doctors (1 unavailable), 3 role accounts, and 2 sample appointments
   npm run dev    # Starts Express API on http://localhost:5000 (or npm start)
   ```
2. **Frontend**
   ```bash
   cd frontend
   npm install
   npm run dev    # Starts Vite dev server on http://localhost:5173
   ```

### Run with Docker Compose

Ensure Docker Desktop is running, verify `.env` (copied from `.env.example` with `MONGO_URI=mongodb://mongodb:27017/medislot`), then run from the project root:
```bash
docker compose up --build
```
In a second terminal (once containers are up), seed the containerized MongoDB once:
```bash
docker compose exec backend npm run seed
```
Open `http://localhost:5173/` (frontend) and `http://localhost:5000/api/v1` (backend). Stop with `Ctrl+C` or `docker compose down`.

Seeded credentials (`backend/seed.js`):
- **Patient:** `patient@medislot.in` / `patient123`
- **Doctor (Dr. Ananya Mehta — Cardiology):** `ananya@medislot.in` / `doctor123`
- **Doctor (Dr. Rohan Kulkarni — Dermatology):** `rohan@medislot.in` / `doctor123`
- **Doctor (Dr. Vikram Patel — Orthopedics, initially unavailable):** `vikram@medislot.in` / `doctor123`
- **Doctor (Dr. Priya Nair — Pediatrics):** `priya@medislot.in` / `doctor123`
- **Admin:** `admin@medislot.in` / `admin123`

---

## API Endpoint & Role Summary (`/api/v1`)

| Method | Endpoint | Allowed Role | Purpose |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Register a patient (`bcrypt` hash, `role` forced to `patient`) |
| `POST` | `/auth/login` | Public | Verify credentials and issue 1h JWT (`id`, `role`) |
| `GET` | `/doctors` | Public | List doctors with fees (`node-cache` 60s TTL, `X-Cache: MISS/HIT`) |
| `GET` | `/doctors/me` | `doctor` | Fetch authenticated doctor's own profile |
| `PATCH` | `/doctors/me/availability` | `doctor` | Toggle own `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/doctors` | `admin` | Create a new doctor and invalidate `doctors:all` cache |
| `PATCH` | `/doctors/:id` | `admin` | Edit doctor details/fee/availability and invalidate cache |
| `GET` | `/users` | `admin` | List all clinic users (password hashes excluded) |
| `GET` | `/appointments` | `admin` | View all clinic appointments across doctors |
| `POST` | `/appointments` | `patient` | Book slot (server fee + 20% video discount, atomic slot-clash check, emits event) |
| `GET` | `/appointments/my` | `patient` | List authenticated patient's appointments (newest first, populated doctor) |
| `GET` | `/appointments/doctor` | `doctor` | List only appointments assigned to the authenticated doctor |
| `PATCH` | `/appointments/:id/cancel` | Owner (`patient`) | Cancel own `booked` appointment (`403` for non-owners, `400` otherwise) |
| `PATCH` | `/appointments/:id/status` | `doctor` | Advance assigned appointment forward-only (`booked` → `checked-in` → `in-consultation` → `completed`) |

### Richardson Maturity Model Assessment

This API reaches **Level 2** of the Richardson Maturity Model.
It exposes resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/appointments/:id/cancel`) paired with semantic HTTP methods (`GET`, `POST`, `PATCH`) and status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing Level 3 HATEOAS hypermedia controls.

---

## Task 2: Lazy Loading Bundle Evidence (`DoctorPanel`)

Measured with `npm run build` (`vite build`) before and after loading `DoctorPanel` via `React.lazy(() => import('./pages/DoctorPanel'))` + `<Suspense>`:

| Build Configuration | Main JS Bundle (`index-*.js`) | Lazy Chunk (`DoctorPanel-*.js`) |
| --- | --- | --- |
| Before lazy loading (static import) | `194.61 kB` (`gzip: 60.48 kB`) | None (bundled in main chunk) |
| After lazy loading (`React.lazy` + `Suspense`) | `191.66 kB` (`gzip: 60.36 kB`) | `4.78 kB` (`gzip: 1.61 kB`) |

Production build output with lazy loading:
```text
dist/index.html                        0.76 kB │ gzip:  0.44 kB
dist/assets/index-DQUNVLNF.css        14.16 kB │ gzip:  3.48 kB
dist/assets/DoctorPanel-BTaP1iui.js    4.78 kB │ gzip:  1.61 kB
dist/assets/index-BF9rPuA1.js        191.66 kB │ gzip: 60.36 kB
```

> **Note on browser screenshots:** Live Chrome DevTools was not connected in this environment, so the terminal build screenshot and DevTools Network tab screenshot (Slow 3G showing `DoctorPanel-*.js` downloading only when `/doctor` is opened) remain to be captured locally using `npm run preview` / Chrome DevTools.

---

## Task 4: Mapped Database Error Example

Mongoose errors are mapped in `backend/middleware/errorHandler.js` into structured JSON without stack traces:

- **Duplicate Key (`11000` → `409 Conflict`):**
  ```json
  {
    "success": false,
    "message": "Duplicate value for email"
  }
  ```
- **ValidationError (`400 Bad Request`):**
  ```json
  {
    "success": false,
    "message": "Please provide a valid email address; Phone number must be exactly 10 digits",
    "errors": [
      "Please provide a valid email address",
      "Phone number must be exactly 10 digits"
    ]
  }
  ```
- **CastError (`400 Bad Request`):**
  ```json
  {
    "success": false,
    "message": "Invalid _id: bad-object-id"
  }
  ```

---

## Task 5: Caching, Event-Driven Processing & Scaling Analysis

### `GET /api/v1/doctors` Cache Response-Time Evidence

Measured across 3 `MISS` requests (cache invalidated via `PATCH /api/v1/doctors/:id` before each) and 3 `HIT` requests:

| Request | `X-Cache` Header | Measured Client RTT |
| --- | --- | --- |
| Request 1 | `MISS` | `18.12 ms` |
| Request 2 | `MISS` | `21.78 ms` |
| Request 3 | `MISS` | `21.21 ms` |
| **MISS Average** | — | **`20.37 ms`** |
| Request 4 | `HIT` | `16.59 ms` |
| Request 5 | `HIT` | `17.65 ms` |
| Request 6 | `HIT` | `17.07 ms` |
| **HIT Average** | — | **`17.10 ms`** |

*(Earlier server-side `requestLogger` handler timings measured `2.04 ms` average on `MISS` vs `0.46 ms` average on `HIT`.)*
Serving cached results from in-memory `node-cache` skips the MongoDB query and deserialization step, delivering consistently lower response latency during repeated doctor-list reads.

### Non-Blocking Event-Driven Reminder Log Evidence

Observed backend console output when booking an appointment (`POST /api/v1/appointments`):
```text
[REMINDER] start 2026-12-08T08:18:02.614Z - Queuing SMS for MS882604197 (Dr. Rohan Kulkarni, 2026-12-08 10:30)
[POST] [/api/v1/appointments] [201] [19.34 ms]
[REMINDER] done 2026-12-08T08:18:04.623Z - SMS sent for MS882604197 (Dr. Rohan Kulkarni, 2026-12-08 10:30)
```
The HTTP `201` response completes in `19.34 ms` before `[REMINDER] done` logs 2 seconds later.

### Multi-Instance Scaling Analysis

Across 3 backend instances behind a load balancer, in-process `node-cache` creates stale reads (invalidating `doctors:all` on Instance A leaves Instances B and C serving outdated availability) and the in-process `EventEmitter` isolates background jobs to one process memory space (losing pending reminders on restart). To keep API servers stateless, replace `node-cache` with a shared **Redis** cache and replace the local `EventEmitter` with an external durable queue such as **BullMQ (Redis)** or **RabbitMQ**. Concurrent slot-booking races across instances are prevented atomically at the database layer using MongoDB's partial unique compound index on `{ doctorId: 1, date: 1, timeSlot: 1 }` (`partialFilterExpression: { status: { $in: ['booked', 'checked-in', 'in-consultation', 'completed'] } }`), verified under parallel `POST /api/v1/appointments` requests returning `201` for the winner and `409` for the concurrent clash.
