# MediSlot Clinic Appointment Booking System

ITUE301: Advanced Web Development Frameworks — Open-Book Practical Examination (Set B).

## Project Structure

- `/frontend` — React (Vite) single-page application
- `/backend` — Express.js REST API, Mongoose ODM, `node-cache`, and Node.js `EventEmitter`

---

## MongoDB Setup

1. Ensure MongoDB is running locally on `127.0.0.1:27017` (or use a MongoDB Atlas connection string).
2. Create `backend/.env` from `backend/.env.example`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=replace_with_a_long_random_secret
   ```
3. Collections created in MongoDB use the exact names: `User`, `Doctor`, and `Appointment`.
4. Seed initial doctors (4 doctors, including 1 with `isAvailable: false`) and demo accounts:
   ```powershell
   cd backend
   npm run seed
   ```
   - Demo Patient: `patient@medislot.in` / `Patient@123`
   - Demo Doctor: `doctor@medislot.in` / `Doctor@123`

---

## Run Instructions

### Backend

```powershell
cd backend
Copy-Item .env.example .env
npm install
npm run seed
npm start
```

The backend starts with `node server.js` (`npm start`) on `http://localhost:5000`.

### Frontend

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. `frontend/.env` configures `VITE_API_URL=http://localhost:5000`.

---

## API Endpoints & Richardson Maturity Model

### Endpoints (`/api/v1`)

- `POST /api/v1/auth/register` — Register a patient (`role` forced to `patient`, bcrypt hash)
- `POST /api/v1/auth/login` — Authenticate user and issue 1h JWT `{ id, role }`
- `GET /api/v1/doctors` — List doctors with `node-cache` (`60s` TTL, `X-Cache: MISS | HIT`)
- `PATCH /api/v1/doctors/:id` — Toggle `isAvailable` (`doctor` role) and invalidate `doctors:all` cache
- `POST /api/v1/appointments` — Book appointment (`patient` role), clash check (`409`), server fee calc, emit `appointment-booked`
- `GET /api/v1/appointments/my` — List logged-in patient appointments sorted newest-first
- `PATCH /api/v1/appointments/:id/cancel` — Cancel own `booked` appointment (`403` if not owner)
- `PATCH /api/v1/appointments/:id/status` — Forward-only status transition (`doctor` role)

### Richardson Maturity Model

This API reaches **Level 2** of the Richardson Maturity Model because it models distinct plural resource URIs (`/api/v1/doctors`, `/api/v1/appointments`), uses standard HTTP verbs (`GET`, `POST`, `PATCH`) with appropriate semantics, and communicates outcomes via standard HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because JSON responses do not embed HATEOAS hypermedia control links.

---

## Task 2: Lazy Loading Bundle-Size Evidence

Measured with `npm run build` (`vite build`) before and after converting `DoctorPanel` to `React.lazy(() => import('./pages/DoctorPanel'))` + `<Suspense>`:

| Build Configuration | Main JS Bundle File | Raw Size | Gzip Size | Separate Chunk |
| --- | --- | --- | --- | --- |
| Before Lazy Loading (eager import) | `dist/assets/index-B3QuduGG.js` | `280.21 kB` | `88.33 kB` | None |
| After Lazy Loading (`React.lazy` + `Suspense`) | `dist/assets/index-CjhMDf7d.js` | `278.04 kB` | `87.98 kB` | `DoctorPanel-D-yf0Dor.js` (`3.61 kB` / `1.39 kB` gzip) |

---

## Task 5(b): In-Memory Cache Response-Time Evidence

Measured across 3 cache `MISS` requests (initial load + after `PATCH /api/v1/doctors/:id` invalidations) and 3 cache `HIT` requests on `GET /api/v1/doctors`:

| Trial | Cache `MISS` Response Time (ms) | Cache `HIT` Response Time (ms) |
| --- | --- | --- |
| Request 1 | `15.58` | `2.07` |
| Request 2 | `4.62` | `3.18` |
| Request 3 | `4.58` | `2.20` |
| **Average** | **`8.26 ms`** | **`2.48 ms`** |

**Interpretation:** Serving `GET /api/v1/doctors` from in-memory `node-cache` reduces average response time by ~70% (`8.26 ms` down to `2.48 ms`) by eliminating MongoDB query round-trips and BSON deserialization during cache hits.

---

## Task 5(d): Horizontal Scaling Analysis (3 Instances Behind a Load Balancer)

When MediSlot scales horizontally to 3 backend instances behind a load balancer, stateful in-process mechanisms break: `node-cache` maintains isolated per-process memory so invalidating `doctors:all` on one instance leaves stale doctor availability on the other two, and the in-process `EventEmitter` only triggers listeners inside the emitting instance while losing pending reminders on crash. Furthermore, the read-then-write slot-clash check (`findOne` followed by `create`) suffers from a race condition across concurrent instances, potentially allowing double-bookings for the same doctor, date, and slot. To preserve **stateless service design**, replace `node-cache` with a shared **Redis** cache, replace the local `EventEmitter` with a durable distributed message queue such as **BullMQ (Redis)** or **RabbitMQ**, and enforce slot uniqueness atomically in MongoDB using a **partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` with `partialFilterExpression: { status: { $ne: 'cancelled' } }`.
