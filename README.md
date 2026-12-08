# MediSlot — Clinic Appointment Booking System (Set B)

**ITUE301: Advanced Web Development Frameworks — Open-Book Practical Examination (CSPIT, CHARUSAT)**

MediSlot is a full-stack healthcare appointment booking platform built with React (Vite), Express.js, and MongoDB (Mongoose). It prevents double-booked clinic slots at both application and database levels, enforces role-based JWT authentication, accelerates doctor listings with `node-cache`, and dispatches SMS reminders asynchronously using a custom Node.js `EventEmitter`.

---

## Tech Stack
- **Frontend:** React 19 (Vite), React Router v7, Lucide React, CSS design tokens
- **Backend:** Node.js, Express.js, Mongoose, `jsonwebtoken`, `bcrypt`, `node-cache`, Node.js `events`
- **Database:** MongoDB (`users`, `doctors`, `appointments` collections via Mongoose models `User`, `Doctor`, `Appointment`)

---

## Project Structure
```text
.
├── .env.example
├── README.md
├── backend/
│   ├── .env.example
│   ├── config/cache.js
│   ├── events/appointmentEvents.js
│   ├── listeners/reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── seed.js
│   └── server.js
├── frontend/
│   ├── .env.example
│   └── src/
└── submission/
    ├── evidence-notes/
    ├── report/
    └── screenshots/
```

---

## Environment Variables

Copy `.env.example` into `/backend/.env` and `/frontend/.env`:

**`/backend/.env`**
```env
PORT=5001
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=replace_with_a_strong_secret_key
```

**`/frontend/.env`**
```env
VITE_API_URL=http://localhost:5001/api/v1
```

---

## Setup & Run Instructions

### 1. MongoDB Setup & Seeding
Start MongoDB locally on `127.0.0.1:27017` (e.g., `brew services start mongodb-community`), then seed doctors and accounts:
```bash
cd backend
npm install
npm run seed
```
Seeded accounts for verification:
- **Patient:** `patient@medislot.com` / `Patient@123`
- **Doctor:** `doctor@medislot.com` / `Doctor@123`

> **Collection Naming Note:** Mongoose stores the `User`, `Doctor`, and `Appointment` schemas in standard pluralized MongoDB collections (`users`, `doctors`, `appointments`).

### 2. Run Backend Server
```bash
cd backend
npm start
# or: node server.js
```
Backend listens on `http://localhost:5001`.

### 3. Run Frontend Application
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

To build for production:
```bash
cd frontend
npm run build
```

---

## REST API Documentation (`/api/v1`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a patient (`bcrypt` hash, role always `patient`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password and issue 1-hour JWT (`{ id, role }`) |
| `GET` | `/api/v1/doctors` | Public | List doctors with `node-cache` (`X-Cache: MISS` / `HIT`) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/api/v1/appointments` | Patient | Book appointment (server fee, clash check `409`, emits reminder) |
| `GET` | `/api/v1/appointments/my` | Patient | List logged-in patient appointments, newest first, populated |
| `GET` | `/api/v1/appointments` | Doctor / Admin | List clinic appointments for Doctor Panel status workflow |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner | Cancel `booked` appointment (`403` if non-owner, `400` if not booked) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance status forward: `booked → checked-in → in-consultation → completed` |

### Fee, Slot & Concurrency Rules
- **Allowed Time Slots:** `09:00`, `09:30`, `10:00`, `10:30`, `11:00`, `11:30`, `12:00`, `12:30`
- **Fee Calculation (server-enforced):** `in-person` = `consultationFee`; `video` = `Math.round(consultationFee * 0.8)`
- **Database Concurrency Guard:** Partial unique index on `{ doctorId: 1, date: 1, timeSlot: 1 }` with `partialFilterExpression: { status: { $in: ['booked', 'checked-in', 'in-consultation', 'completed'] } }` ensures concurrent simultaneous bookings cannot double-book an active slot while still allowing cancelled slots to be rebooked.

### Error Response Examples
- **ValidationError (`400`):** `{ "success": false, "message": "Phone number must be exactly 10 digits", "errors": ["Phone number must be exactly 10 digits"] }`
- **Duplicate Key (`409`):** `{ "success": false, "message": "Duplicate value for email: record already exists" }`
- **CastError (`400`):** `{ "success": false, "message": "Invalid _id: invalid-id" }`

---

## Richardson Maturity Model Level

**Level Achieved: Level 2 (Resources + HTTP Verbs + Standard Status Codes)**

MediSlot models domain resources with plural nouns (`/api/v1/doctors`, `/api/v1/appointments`) and uses explicit HTTP verbs (`GET`, `POST`, `PATCH`) paired with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not embed hypermedia links (`_links` / HATEOAS) in JSON payloads, so it reaches Level 2 rather than Level 3.

---

## Lazy Loading & Bundle-Size Evidence (Task 2)

Measured using `npm run build` (`vite build`) on the MediSlot frontend:

| Build Configuration | Main JS Bundle | Separate `DoctorPanel` Chunk |
| :--- | :--- | :--- |
| Eager import (`DoctorPanel` bundled in main chunk) | `dist/assets/index-BHGHgnK6.js` (`320.17 kB` / `97.19 kB` gzip) | None |
| Lazy-loaded (`React.lazy` + `Suspense`) | `dist/assets/index-bn5_rjmK.js` (`320.65 kB` / `97.88 kB` gzip) | `dist/assets/DoctorPanel-Wdjndo8N.js` (`5.14 kB` / `2.10 kB` gzip) |

`DoctorPanel` uses `React.lazy(() => import('./pages/DoctorPanel'))` and `<Suspense>` with fallback `"Loading doctor tools…"` so non-doctor users never download doctor tools unless `/doctor` is opened by a `doctor` role user.

---

## Cache Performance Measurements (Task 5b)

`GET /api/v1/doctors` caches the MongoDB query in `node-cache` under key `doctors:all` with a 60-second TTL, sets `X-Cache: MISS` or `HIT`, and invalidates `doctors:all` whenever `PATCH /api/v1/doctors/:id` runs.

### Postman Response-Time Table (Populate from Postman GUI)
| Request | Postman Measurement |
| :--- | :--- |
| MISS 1 | _Pending Postman GUI capture_ |
| MISS 2 | _Pending Postman GUI capture_ |
| MISS 3 | _Pending Postman GUI capture_ |
| **MISS Average** | _Pending_ |
| HIT 1 | _Pending Postman GUI capture_ |
| HIT 2 | _Pending Postman GUI capture_ |
| HIT 3 | _Pending Postman GUI capture_ |
| **HIT Average** | _Pending_ |

### Automated HTTP Client Verification Timings (Local `127.0.0.1:5002`)
For automated regression verification prior to Postman GUI capture, 3 `MISS` and 3 `HIT` requests recorded `1.15 ms`, `0.93 ms`, `0.83 ms` (avg `0.97 ms`) vs `0.48 ms`, `0.34 ms`, `0.26 ms` (avg `0.36 ms`). Serving from in-memory `node-cache` avoids MongoDB round-trip and Mongoose document query overhead, cutting response latency by ~63% locally.

---

## Event-Driven Asynchronous Reminder Evidence (Task 5c)

Captured from `node server.js` console output during `POST /api/v1/appointments`:

```text
[REMINDER] start 2026-12-08T09:14:17.603Z | MS1796721257603863 | Dr. Ananya Mehta | 2027-03-12 11:00
2026-12-08T09:14:17.604Z [POST] [/api/v1/appointments] [201] [2.18 ms]
...
[REMINDER] done 2026-12-08T09:14:19.605Z | SMS reminder sent for MS1796721257603863
```

The `requestLogger` line confirms HTTP `201` was sent in `2.18 ms` (~2 seconds before `[REMINDER] done`), and listener errors are caught in `try/catch` so failures never crash the Express process.

---

## Scaling Analysis — 3 Backend Instances Behind a Load Balancer (Task 5d)

Running three Express instances behind a load balancer exposes the limits of single-process state: **`node-cache`** maintains separate per-process memory, so invalidating `'doctors:all'` on Instance A leaves stale doctor availability on Instances B and C until TTL expiry—this should be replaced with a shared **Redis** cache. Similarly, the in-process **`EventEmitter`** only executes inside the receiving instance and loses pending reminders if that container restarts, so background work should move to a durable queue/broker (**BullMQ** with Redis or **RabbitMQ**). Finally, an application-level `findOne` check alone has a cross-instance race condition when two patients book the same slot simultaneously, which we mitigate with MongoDB's **partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` so all Express instances remain stateless.

---

## Submission Evidence & Report
- Screenshots folder: [submission/screenshots/](file:///Users/hepin/Desktop/Awdf/submission/screenshots) (contains verified `01_my_appointments.png`)
- Manual capture instructions for remaining GUI screenshots: [MANUAL_CAPTURE_GUIDE.md](file:///Users/hepin/Desktop/Awdf/submission/evidence-notes/MANUAL_CAPTURE_GUIDE.md)
- Examination report: [24AIML004_SetB_Report.pdf](file:///Users/hepin/Desktop/Awdf/submission/report/24AIML004_SetB_Report.pdf)
