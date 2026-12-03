# Setup: from download to a working planner

## 1. Install the prerequisites

Use Node.js 22.13 or newer, Python 3.11 or newer, Git, and VS Code. Run `node -v` and `python --version`. On Windows, `py` can replace `python` if needed. On macOS, use `python3` if `python` is not available.

Install the frontend from the repository root:

```bash
npm ci
```

Create a Python environment (this keeps this project's packages separate):

```bash
python -m venv .venv
```

Activate it:

- Windows PowerShell: `.venv\Scripts\Activate.ps1`
- Windows Command Prompt: `.venv\Scripts\activate.bat`
- macOS/Linux: `source .venv/bin/activate`

If PowerShell refuses activation, use `.venv\Scripts\python.exe` instead of `python` in subsequent commands. You do not need to change system security settings.

```bash
python -m pip install -r backend/requirements.txt
```

## 2. Create a Firebase project

Use https://console.firebase.google.com/ . Create/select your own project. You do not need paid billing merely to configure this app. Check the current Firebase Spark/free-plan limits; do not enable paid billing just to follow these steps.

1. Add a **Web app** in Project settings. Copy its Firebase configuration values.
2. Under **Authentication > Sign-in method**, enable **Google**, choose the support email, and save.
3. Under **Authentication > Settings > Authorized domains**, add `localhost` for local development and your real domain when you deploy. Domain setup may vary by Firebase console version.
4. Create a **Cloud Firestore** database in production mode. Pick an appropriate region before creating it.
5. Set Firestore rules to the contents of the root `firestore.rules`. Direct browser database reads/writes are denied; the Python Admin SDK performs authorized operations.
6. Under **Project settings > Service accounts**, generate a private key for your own backend. Save it as `backend/service-account.json`, which is ignored by Git. This file is a secret. Do not upload it to GitHub, the frontend, or chat. For production, put it outside the source tree and reference its absolute path.

Unlike the workshop's random browser user ID, Tempo uses Firebase's verified ID token. The frontend sends the token; Python validates it before looking up the account's planner. You do not need to write a password system.

## 3. Frontend environment file

Copy `.env.example` to `.env` at the repository root (VS Code copy/paste is fine).

```dotenv
VITE_FIREBASE_API_KEY=your_firebase_web_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_APP_ID=your-web-app-id
VITE_API_URL=
```

These Firebase web settings identify your app and are public. `VITE_` variables are bundled into browser code. **Never put the Gemini key or Firebase private key in a `VITE_` variable.** Leave `VITE_API_URL` blank locally: Vite forwards `/api` requests to Python. If deploying frontend/backend to separate origins, set it to the Python server's HTTPS origin and rebuild.

## 4. Backend environment file

Copy `backend/.env.example` to `backend/.env`:

```dotenv
GEMINI_API_KEY=your_existing_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
FIREBASE_SERVICE_ACCOUNT_PATH=service-account.json
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Relative service-account paths resolve from `backend/`. `python-dotenv` loads this file regardless of the current terminal folder. Host-provided environment variables take precedence. Restart Python after edits. Restart Vite after frontend `.env` edits.

Your old `.dev.vars` is not read by this remake. Copy only its Gemini configuration into `backend/.env`; do not commit either file. Confirm the secrets are ignored:

```bash
git check-ignore .env backend/.env backend/service-account.json
git ls-files .env backend/.env backend/service-account.json
```

The first command should print those paths; the second should print nothing.

## 5. Start both parts

With the virtual environment activated, from the repository root:

```bash
python -m uvicorn backend.main:app --reload --port 8000
```

Open a second terminal in the root:

```bash
npm run dev
```

Open Vite's URL. Visit `http://localhost:8000/health` to check Python. Visit `http://localhost:8000/docs` to inspect the routes. Click the existing **Sign in** link to use Google sign-in. The layout and link styling have not changed; its authentication provider has.

## 6. Verify the three main features

- To-do list: create a task, refresh the page, and confirm it remains. Complete it and check Completed. Open two tabs and verify a stale save tells you to reload instead of overwriting.
- AI: ask a general question. Then describe the AIS meeting without a date. Answer its follow-up, review its short title/time/location, and save. Upload a real event screenshot with the paperclip. A configured key label is not proof that the API works; the actual request checks it.
- Schedule: upload a PDF, review the extracted classes, fill any missing semester dates, and save. Check multiple weekdays and click a class to verify its professor/room. Import again to check duplicate handling.
- Extras: add a goal, reserve time, change preferences, export data, and check in-app reminders.

## No-spend expectations and privacy

Use eligible Gemini free-tier and Firebase Spark projects. Check provider dashboards for current limits; this app cannot inspect your billing tier. Do not enable billing to bypass quota errors. AI is capped at 30 requests per user per UTC day and 200 across this server's Firebase project; both chat and PDF uploads count. Requests that reach the provider can count even if they fail. Provider limits may be lower. The app does not retry automatically or switch to a paid model/provider.

Messages, schedule context, PDFs, and images are sent to Gemini when requested. Images/PDFs are not saved by Tempo. Free-tier provider data policies still apply. Never upload unnecessary sensitive records.

## Common problems

| Symptom                                    | Check                                                                                                     |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Cannot connect / API returns 502 from Vite | Python must be running on port 8000.                                                                      |
| Sign in says Firebase is not configured    | Fill root `.env`, restart Vite.                                                                           |
| Google rejects the domain                  | Add your exact domain in Firebase Authentication's authorized domains.                                    |
| Server says Firebase setup failed          | Check the private key file, its project, and its path in backend/.env.                                    |
| Planner cannot save                        | Enable Firestore, check backend configuration, and sign in again.                                         |
| AI is not connected                        | Fill backend/.env, restart Python.                                                                        |
| Gemini rejects the key/model               | Check API key restrictions and current model availability; change GEMINI_MODEL if required.               |
| Quota reached                              | Wait for the relevant reset. Tempo's counters reset on UTC date change; Google's quota window may differ. |
| Old planner appears empty                  | Accounts/storage changed. Follow MIGRATION.md before creating new data.                                   |
