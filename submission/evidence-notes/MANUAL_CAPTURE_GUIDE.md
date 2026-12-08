# Manual Screenshot & Postman Evidence Capture Guide (Set B)

Already captured in `submission/screenshots/`:
- `01_my_appointments.png` — Live `MyAppointmentsPage` screenshot (`AppointmentCard`s, status badges, `DD/MM/YYYY` dates, single `₹`, and both filter dropdowns).

Remaining screenshots to capture from your desktop GUI tools before final PDF export:

1. **Screenshot 2 (`02_booking_201.png`) — Postman Successful Booking (`201`)**
   - Sign in as patient (`POST http://localhost:5001/api/v1/auth/login` with `patient@medislot.com` / `Patient@123`) and copy the JWT `token`.
   - Send `POST http://localhost:5001/api/v1/appointments` with `Authorization: Bearer <token>` and JSON body:
     ```json
     {
       "doctorId": "<ananya_or_rohan_id_from_GET_doctors>",
       "date": "2027-08-15",
       "timeSlot": "10:00",
       "visitType": "video"
     }
     ```
   - Capture Postman showing the request, `201 Created` status, and returned `appointmentNo` + server-computed `fee`.

2. **Screenshot 3 (`03_double_booking_409.png`) — Postman Double Booking (`409`)**
   - Re-send the exact same `POST /api/v1/appointments` (`doctorId`, `date`, `timeSlot`) without cancelling.
   - Capture Postman showing `409 Conflict` and `{ "success": false, "message": "This time slot is already booked for the selected doctor" }`.

3. **Screenshot 4 & 5 (`04_cache_miss.png`, `05_cache_hit.png`) + Postman Timings**
   - First invalidate cache by logging in as doctor (`doctor@medislot.com` / `Doctor@123`) and calling `PATCH http://localhost:5001/api/v1/doctors/<id>`, OR restart `node server.js`.
   - Call `GET http://localhost:5001/api/v1/doctors` in Postman:
     - Capture Headers tab showing `X-Cache: MISS` and record Postman response time (`MISS 1`).
     - Call `GET /doctors` again right after: capture Headers tab showing `X-Cache: HIT` and record Postman response time (`HIT 1`).
     - Repeat (`PATCH /doctors/:id` -> `GET /doctors`) to record `MISS 2`, `MISS 3`, and 2 more `GET /doctors` calls for `HIT 2`, `HIT 3`.
     - Enter your 6 Postman response times and averages into `README.md`.

4. **Screenshot 6 (`06_lazy_build_output.png`) — Production Build Output**
   - Run `cd frontend && npm run build` in terminal and capture the output showing `dist/assets/DoctorPanel-Wdjndo8N.js` as a separate chunk.

5. **Screenshot 7 (`07_slow_3g_network.png`) — Chrome DevTools Slow 3G Network Tab**
   - Open `http://localhost:5173` (or `npm run preview`), open Chrome DevTools -> **Network** -> enable **Slow 3G** throttling.
   - Sign in as doctor (`doctor@medislot.com` / `Doctor@123`) or navigate first on a patient page (`/my-appointments`) showing `DoctorPanel` chunk is not downloaded, then navigate to `/doctor` showing `DoctorPanel-*.js` downloading on demand.

6. **Screenshot 8 (`08_reminder_logs.png`) — Terminal Async Reminder Logs**
   - Capture the `node server.js` terminal output right after `POST /api/v1/appointments` showing:
     `[POST] [/api/v1/appointments] [201]` logged ~2 seconds before `[REMINDER] done`.

7. **Screenshot 9 (`09_mongodb_compass.png`) — MongoDB Compass**
   - Connect MongoDB Compass to `mongodb://127.0.0.1:27017/medislot`, open `appointments` collection, and capture a saved `Appointment` document.

8. **Screenshot 10 (`10_error_handling.png`) — Error Mapping (`400` / `409`)**
   - Capture Postman returning `400` (`CastError` on `PATCH /api/v1/doctors/invalid-id` or `ValidationError` on invalid phone at `/api/v1/auth/register`) or `409` (duplicate email on `/api/v1/auth/register`).
