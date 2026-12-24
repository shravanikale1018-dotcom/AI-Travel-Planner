# TripGen AI — Project Audit

Audit date: 24 December 2026  
Workspace: `smart_travel_planner` (the application inside `smart_travel_planner.zip`)

The GitHub repository `shravanikale1018-dotcom/AI-Travel-Planner` currently contains documentation and empty `Backend`, `Frontend`, and `Database` folders. The runnable application lives in this workspace. This audit covers that application. No new project was created and the existing stack was kept: React 19, Vite 8, Java 24, Spring Boot 4, Maven, Spring Data JPA, MySQL, session cookies, and CSRF.

## What is already implemented

- Spring Boot application with MySQL, `ddl-auto=update`, and a health endpoint at `GET /api/health`.
- Email OTP authentication, HTTP session login, logout, CSRF (`GET /api/auth/csrf`), and rate limiting.
- Trip CRUD owned by the signed-in user (`/api/trips`).
- Saved AI plan snapshots (`/api/plans`) and agent execution logs.
- React workspace with the existing teal TripGenie sidebar, smart planner, chat, agent explorer, peer demo, and My Trips.
- Browser-side Open Agentic Web planner. The user supplies their own LLM key in the browser. Hotel output from that planner is explicitly unverified search guidance, not a booking.

## What was incomplete or missing

- No password registration, password hashing, profile fields, or admin role. Authentication was OTP-only.
- No server-side Google Gemini integration. API keys, when used, lived in browser storage.
- No expense records, remaining-budget calculation, or budget chart.
- No hotel, room, image, review, guest, booking, or payment tables.
- No hotel search, filters, room availability, booking, cancellation, or admin hotel management.
- No way to edit a saved itinerary after it was stored.
- `README.md` still described the app as a health-check skeleton and mentioned Java 25.
- `Documentation` in the GitHub repo describes PostgreSQL. This application is configured for MySQL.

## What was kept on purpose

- Email OTP login, session cookies, and CSRF.
- Trip, trip-plan, and agent-log APIs and the existing planner UI.
- Package layout: controller, service, repository, entity, DTO.
- Visual system: DM Sans, DM Serif Display, teal sidebar, and current navigation items.

## Implementation plan (completed in this pass)

1. Add password registration and login beside OTP, with BCrypt hashes, profile updates, and `USER` / `ADMIN` roles.
2. Add expense records and a budget summary for each saved trip.
3. Add hotel inventory, search, filters, details, quotes, bookings, cancellation rules, and admin management.
4. Seed clearly labeled sample hotels only when the hotel table is empty.
5. Add a Gemini client that keeps `GEMINI_API_KEY` on the server, with a labeled fallback when the key or the service is unavailable.
6. Recommend hotels from the database. Do not invent availability or claim an external reservation.
7. Extend the existing React navigation with Hotels, Bookings, Budget, and Admin.
8. Compile the backend, run unit tests that do not require MySQL, and run the frontend production build.

## Security notes

- Gemini keys are read from the environment and are not written into frontend source.
- Bookings are loaded by user id. A user cannot read or cancel another user's booking through the user APIs.
- Room availability is checked inside the booking transaction with a row lock.
- Confirmed and pending stays for the same room cannot exceed that room's unit count on overlapping dates.
- Admin hotel routes require role `ADMIN`. Public registration cannot create an admin.
- Sample bookings record an internal payment row. They do not charge a card or call a hotel provider.
