# MediSlot — Clinic Appointment Booking System (Set B)

**ITUE301: Advanced Web Development Frameworks — Open-Book Practical Examination (CSPIT, CHARUSAT)**

MediSlot is a full-stack healthcare appointment booking platform built with React (Vite), Express.js, and MongoDB (Mongoose). It eliminates double-booked clinic slots, enforces role-based JWT authentication, speeds up doctor listings with in-memory caching (`node-cache`), and dispatches SMS reminders asynchronously using a custom Node.js `EventEmitter`.

---

## Tech Stack
- **Frontend:** React 19 (Vite), React Router v7, Lucide React, CSS design tokens
- **Backend:** Node.js, Express.js, Mongoose, `jsonwebtoken`, `bcrypt`, `node-cache`, Node.js `events`
- **Database:** MongoDB (`User`, `Doctor`, `Appointment` collections with schema validation & compound indexes)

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
└── frontend/
    ├── .env.example
    └── src/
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
Ensure MongoDB is running locally on `127.0.0.1:27017` (e.g., `brew services start mongodb-community`), then seed doctors and demo accounts:
```bash
cd backend
npm install
npm run seed
```
Seeded accounts (for testing & demonstration):
- **Patient:** `patient@medislot.com` / `Patient@123`
- **Doctor:** `doctor@medislot.com` / `Doctor@123`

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
| `GET` | `/api/v1/appointments` | Doctor | List clinic appointments for Doctor Panel status workflow |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner | Cancel `booked` appointment (`403` if non-owner, `400` if not booked) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance status forward: `booked → checked-in → in-consultation → completed` |

### Fee & Slot Rules
- **Allowed Time Slots:** `09:00`, `09:30`, `10:00`, `10:30`, `11:00`, `11:30`, `12:00`, `12:30`
- **Fee Calculation (server-enforced):** `in-person` = `consultationFee`; `video` = `Math.round(consultationFee * 0.8)`

---

## Richardson Maturity Model Level

**Level Achieved: Level 2 (Resources + HTTP Verbs + Standard Status Codes)**

MediSlot exposes resource-oriented plural endpoints (`/api/v1/doctors`, `/api/v1/appointments`) and uses semantically appropriate HTTP methods (`GET`, `POST`, `PATCH`) along with meaningful status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not embed hypermedia control links (`_links`) in responses, so it reaches Level 2 rather than Level 3 (HATEOAS).

---

## Lazy Loading Bundle-Size Comparison (Task 2)

Measured using `npm run build` (`vite build`) on the final MediSlot frontend codebase:

| Build Configuration | Main JS Bundle (`dist/assets/index-*.js`) | Lazy `DoctorPanel` Chunk |
| :--- | :--- | :--- |
| Before `React.lazy` (eager `import DoctorPanel`) | `320.17 kB` (`97.19 kB` gzip) | None (bundled in main chunk) |
| After `React.lazy` + `Suspense` | `316.58 kB` (`96.81 kB` gzip) | `5.14 kB` (`2.10 kB` gzip) |

---

## Cache Response-Time Measurements (Task 5b)

Measured locally against `GET http://127.0.0.1:5001/api/v1/doctors` (cache invalidated via `PATCH /api/v1/doctors/:id` prior to each MISS sample; verify interactively in Postman GUI for report screenshots):

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| :--- | :--- | :--- |
| Sample 1 | `1.36 ms` | `0.49 ms` |
| Sample 2 | `1.38 ms` | `0.40 ms` |
| Sample 3 | `0.90 ms` | `0.32 ms` |
| **Average** | **`1.21 ms`** | **`0.40 ms`** |

**Interpretation:** Serving `GET /api/v1/doctors` from `node-cache` (`HIT`, `0.40 ms` average) is roughly 3× faster than querying MongoDB (`MISS`, `1.21 ms` average) because it eliminates database round-trip and document deserialization overhead.

---

## Event-Driven Reminder Console Evidence (Task 5c)

Captured from `node server.js` output during `POST /api/v1/appointments`:

```text
[REMINDER] start 2026-12-08T09:06:02.662Z | MS1796720762661524 | Dr. Ananya Mehta | 2027-01-29 11:00
2026-12-08T09:06:02.662Z [POST] [/api/v1/appointments] [201] [2.24 ms]
...
[REMINDER] done 2026-12-08T09:06:04.663Z | SMS reminder sent for MS1796720762661524
```

The `requestLogger` confirms the `201` response is sent in `2.24 ms`, roughly 2 seconds before `[REMINDER] done` completes.

---

## Scaling Analysis — 3 Backend Instances Behind a Load Balancer (Task 5d)

Running three Express instances behind a load balancer breaks our three in-process mechanisms because each instance holds isolated memory and cannot coordinate state. First, **`node-cache` becomes inconsistent** across instances (invalidating `'doctors:all'` on Instance A leaves stale data on Instances B and C), so it should be replaced with a shared distributed cache like **Redis** for stateless consistency. Second, the **in-process `EventEmitter`** runs only inside the handling instance and loses pending reminders if that instance crashes or restarts, so background jobs should be offloaded to a durable message broker/queue such as **BullMQ (Redis)** or **RabbitMQ**. Third, the **`findOne` + `create` slot-clash check has a race condition** when two patients hit different instances simultaneously, which requires database-level concurrency protection via a **MongoDB partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` (`partialFilterExpression: { status: { $ne: 'cancelled' } }`) so all instances remain truly stateless.
