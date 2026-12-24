# Email OTP Authentication Setup

## Security behavior

- OTPs are generated with `SecureRandom`, HMAC-SHA256 hashed with `APP_AUTH_OTP_PEPPER`, stored with a configurable expiry, and consumed after a successful verification.
- Wrong-code attempts, resend cooldown, and email/IP request buckets are enforced on the backend. Rate-limit keys are HMAC-hashed before storage.
- Successful verification creates an HttpOnly server session. `GET /api/auth/me` restores that session; `POST /api/auth/logout` invalidates it.
- CSRF protection is enabled for state-changing requests. The React client retrieves a token from `/api/auth/csrf` and sends it in `X-CSRF-TOKEN`.
- The app does not print or return OTPs. If SMTP or the OTP pepper is missing, the request returns a clear service-unavailable response and no success is claimed.

## Configure the backend

1. Copy `.env.example` as a reference only. Do not commit a local `.env` file. Spring Boot does not automatically load `.env`, so enter variables in your IntelliJ Run Configuration or the process environment.
2. Set `DB_PASSWORD` to the local `travelplanner_app` account password. The default URL is `jdbc:mysql://localhost:3306/travelplanner` and the default user is `travelplanner_app`; `DB_URL` and `DB_USERNAME` can be overridden. The previous datasource password was embedded in `application.properties`; it has been removed from the working file. Rotate that credential because it was previously stored in source.
3. For Gmail SMTP, use `MAIL_HOST=smtp.gmail.com`, `MAIL_PORT=587`, `MAIL_SMTP_AUTH=true`, and `MAIL_SMTP_STARTTLS=true`. Enable 2-Step Verification on the Google account, create a Google App Password for mail, then use the full Gmail address for both `MAIL_USERNAME` and `MAIL_FROM`, and the App Password (not the normal account password) for `MAIL_PASSWORD`. Google must allow the sender account to use SMTP. Never place these values in this file or source control.
4. Generate a random secret of at least 32 characters for `APP_AUTH_OTP_PEPPER`. Keep the same pepper across restarts. Changing it invalidates outstanding OTP challenges.
5. Keep `SESSION_COOKIE_SECURE=false` for local HTTP only. Set it to `true` behind HTTPS in a deployed environment.
6. Optional controls default to a five-minute OTP expiry, 60-second resend cooldown, five incorrect verification attempts, five email requests per ten minutes, and twenty IP requests per ten minutes.

PowerShell can prompt for a secret without echoing it, then set it only for that terminal process. Do this locally, not in chat or source files:

```powershell
$secureValue = Read-Host 'Enter the value' -AsSecureString
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', $secureValue).Password
```

Use the same prompt pattern for SMTP credentials and the OTP pepper, then start Spring Boot from that same terminal. For IntelliJ, enter the environment variables in the Run Configuration environment variables field. Do not paste secrets into `application.properties`, React files, or Git.

To load the already-generated per-user pepper into a fresh PowerShell process without printing it, run `$env:APP_AUTH_OTP_PEPPER = [Environment]::GetEnvironmentVariable('APP_AUTH_OTP_PEPPER', 'User')` and confirm only that it is set with `if ($env:APP_AUTH_OTP_PEPPER) { 'pepper available' }`. Start IntelliJ from that PowerShell process if it must inherit this value, or add the secret through IntelliJ's Run Configuration environment field.

## Existing trip data

The `Trip.user_id` relation is nullable. Existing trip rows are preserved as legacy unassigned trips; they are not automatically claimed by whichever user logs in first. Authenticated `GET /api/trips` only returns rows owned by that authenticated account, and new trips receive their owner from the server-side session. If legacy trips need to be assigned later, review each trip and use a separately approved, auditable ownership migration. Do not bulk-assign them by guess.

Hibernate `ddl-auto=update` is retained for this development increment. It only adds the auth tables and nullable `user_id` column in this flow. For production, use a reviewed, versioned migration and take a backup before applying schema changes.

## Run locally

1. Set the required environment values in the backend run process.
2. Start the Spring Boot application on the configured local port. The Vite `/api` proxy remains aimed at `http://localhost:8083`; configure the backend run port to match that proxy.
3. Start the frontend from `frontend` with `npm run dev`.
4. Open the Vite URL, enter a real inbox address, request a code, and retrieve the message from that inbox. No development/test OTP is shown in the UI or API.
5. Verify the code. The dashboard and trips remain unavailable until `/api/auth/me` confirms the server session.
6. Log out and refresh. The login screen should return; direct `GET /api/trips` without a session should return `401`.

## Endpoints

- `GET /api/auth/csrf`: obtains the CSRF token used by unsafe requests.
- `POST /api/auth/request-otp`: JSON body `{ "email": "person@example.com" }`; returns generic delivery wording, expiry, and resend timing.
- `POST /api/auth/verify-otp`: JSON body `{ "email": "person@example.com", "otp": "123456" }`; creates the authenticated server session when valid.
- `GET /api/auth/me`: returns the authenticated user's ID and email, or `401` without a session.
- `POST /api/auth/logout`: invalidates the session and requires CSRF.
- `GET /api/trips` and `POST /api/trips`: now require authentication and operate only on the signed-in user's trips.

All auth endpoints are same-origin through Vite's `/api` proxy. Do not expose SMTP, DB, session, or OTP pepper settings to Vite.
