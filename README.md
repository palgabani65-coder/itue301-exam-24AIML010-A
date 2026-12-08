# MediSlot — Clinic Appointment Booking System

Full-stack MERN clinic appointment booking platform built for **ITUE301 (SET B)** at CSPIT, CHARUSAT.

## Architecture & Setup

- **Backend (`backend/`)**: Express REST API at `/api/v1/` with MongoDB/Mongoose (`User`, `Doctor`, `Appointment` collections), JWT authentication, bcryptjs password hashing, `node-cache` (60s TTL), and an asynchronous Node.js `EventEmitter` reminder pipeline.
- **Frontend (`frontend/`)**: React + Vite SPA with `React Router`, `AuthContext`, protected routes, lazy-loaded `DoctorPanel`, and a presentational `AppointmentCard`.

### Running Locally

1. **Backend**
   ```bash
   cd backend
   npm install
   npm run seed   # Seeds 4 doctors (1 unavailable), demo patient & doctor accounts
   npm start      # Starts Express API on http://localhost:5000
   ```
2. **Frontend**
   ```bash
   cd frontend
   npm install
   npm run dev    # Starts Vite dev server on http://localhost:5173
   ```

Demo credentials (seeded by `backend/seed.js`):
- **Patient:** `patient@medislot.in` / `patient123`
- **Doctor:** `doctor@medislot.in` / `doctor123`
- **Admin:** `admin@medislot.in` / `admin123`

---

## Task 2: Lazy Loading Bundle Size Comparison

Measured with `npm run build` (`vite build`) before and after switching `DoctorPanel` to `React.lazy(() => import('./pages/DoctorPanel'))` + `<Suspense>`:

| Build Configuration | Main JS Bundle (`index-*.js`) | Lazy Chunk (`DoctorPanel-*.js`) |
| --- | --- | --- |
| Before lazy loading (static import) | `185.25 kB` (`gzip: 58.97 kB`) | None (bundled in main chunk) |
| After lazy loading (`React.lazy` + `Suspense`) | `182.53 kB` (`gzip: 58.74 kB`) | `4.23 kB` (`gzip: 1.50 kB`) |

Production build output with lazy loading:
```text
dist/index.html                        0.76 kB │ gzip:  0.43 kB
dist/assets/index-BUeUjFGw.css        13.41 kB │ gzip:  3.34 kB
dist/assets/DoctorPanel-C4j5fmzo.js    4.23 kB │ gzip:  1.50 kB
dist/assets/index-DPPojAD1.js        182.53 kB │ gzip: 58.74 kB
```

---

## Task 3: Richardson Maturity Model Level

This API reaches **Level 2** of the Richardson Maturity Model.
It exposes distinct resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/appointments/:id/cancel`) paired with appropriate HTTP methods (`GET`, `POST`, `PATCH`) and semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing Level 3 HATEOAS hypermedia links.

---

## Task 4: Database Error Mapping Example

Mongoose errors are intercepted in `backend/middleware/errorHandler.js` and converted into structured JSON (`{ success: false, message }`) without stack traces:

- **Duplicate Key (`11000` → `409 Conflict`):** Registering an already-existing email (`aarav@medislot.in`):
  ```json
  {
    "success": false,
    "message": "Duplicate value for email"
  }
  ```
- **ValidationError (`400 Bad Request`):** Registering with an invalid email and 3-digit phone number:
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
- **CastError (`400 Bad Request`):** Calling `PATCH /api/v1/appointments/bad-object-id/cancel`:
  ```json
  {
    "success": false,
    "message": "Invalid _id: bad-object-id"
  }
  ```

---

## Task 5: Caching, Event-Driven Processing & Scaling Analysis

### (b) `GET /api/v1/doctors` Cache Response-Time Evidence

| Request | `X-Cache` Header | Server Handler Time (`requestLogger`) | Client Round-Trip Time |
| --- | --- | --- | --- |
| Request 1 | `MISS` | `2.21 ms` | `21.90 ms` |
| Request 2 | `MISS` | `2.27 ms` | `20.33 ms` |
| Request 3 | `MISS` | `1.63 ms` | `20.46 ms` |
| **MISS Average** | — | **`2.04 ms`** | **`20.90 ms`** |
| Request 4 | `HIT` | `0.52 ms` | `17.94 ms` |
| Request 5 | `HIT` | `0.33 ms` | `16.73 ms` |
| Request 6 | `HIT` | `0.54 ms` | `18.22 ms` |
| **HIT Average** | — | **`0.46 ms`** | **`17.63 ms`** |

Cache hits eliminate the MongoDB query and document serialization overhead, reducing server-side processing time by roughly **77%** (`2.04 ms` down to `0.46 ms`, and even greater savings under remote DB or morning-rush load).

### (c) Non-Blocking Event-Driven SMS Reminder Evidence

Observed backend console output when booking an appointment (`POST /api/v1/appointments`):
```text
[REMINDER] start 2026-12-08T08:18:02.614Z - Queuing SMS for MS882604197 (Dr. Rohan Kulkarni, 2026-12-08 10:30)
[POST] [/api/v1/appointments] [201] [19.34 ms]
[REMINDER] done 2026-12-08T08:18:04.623Z - SMS sent for MS882604197 (Dr. Rohan Kulkarni, 2026-12-08 10:30)
```
The `[POST] [/api/v1/appointments] [201] [19.34 ms]` log line completes immediately while the 2-second reminder listener finishes asynchronously afterward (`2.01 s` later).

### (d) Multi-Instance Scaling Analysis

Running 3 instances behind a load balancer breaks in-memory state because each instance stays stateful in its own process memory:
1. **`node-cache`:** Each instance caches its own copy of `doctors:all`; when a doctor toggles availability on Instance A, Instances B and C keep serving stale `HIT` responses until their 60s TTL expires — replace with a shared **Redis** cache.
2. **In-process `EventEmitter`:** Events emitted on Instance A are invisible to listeners or workers on other instances, and pending 2-second reminders are lost if that instance restarts — replace with a durable external message queue/broker (**BullMQ + Redis** or **RabbitMQ**).
3. **Slot-clash check:** Concurrent `findOne` + `create` requests on different instances pass the check simultaneously and double-book the same slot — add a **partial unique MongoDB index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` with `partialFilterExpression: { status: { $ne: 'cancelled' } }` (or a distributed Redis lock) so the database enforces uniqueness atomically, keeping the API nodes truly stateless.
