# Migration and deployment

## What changed

The `devday-remake` branch replaces Vinext/Cloudflare Workers/D1 and ChatGPT sign-in with Vite/React JavaScript, FastAPI Python, Firebase Google sign-in, and Firestore. The original CSS and feature UI are retained. Unused generated UI components and hosting wrappers are removed. They remain recoverable in Git history.

The current live site and `main` are not replaced by creating this branch. The old hosting setup expects a JavaScript Worker; it cannot run this Python server unchanged. Do not merge expecting the existing Sites deployment to automatically work.

## Your required changes

1. Follow `SETUP.md` to create the Firebase project, enable Google sign-in, create Firestore, and apply `firestore.rules`.
2. Copy the root `.env.example` to `.env`, and enter your Firebase web app values.
3. Copy `backend/.env.example` to `backend/.env`. Set `GEMINI_API_KEY` and the Firebase private service-account file path. The old `.dev.vars` is no longer read.
4. Install Node and Python dependencies; run both development servers.
5. Test with your own Firebase account and Gemini quota before deploying.

## Preserve existing planner data

Old ChatGPT account IDs and new Firebase UIDs are different, so data cannot be matched automatically.

1. On the old site, sign in and use **Preferences → Export my planner**. Keep that JSON as a backup.
2. Sign into the new app using Google. Copy the user's UID from Firebase Console → Authentication → Users.
3. With the Python virtual environment activated and backend configuration set, run from the repository root:

```bash
python -m backend.import_planner path/to/tempo-planner.json YOUR_FIREBASE_UID
```

The importer validates the planner and refuses to overwrite any existing account document. Import before saving anything in the new account. If you already saved, keep both exports and resolve the data manually; this script deliberately does not merge or delete existing data.

Refresh the new app and check tasks, recurring class dates/details, goals, and preferences. Keep the original site and export until you have checked the new account.

## Production options

The simplest arrangement is one Python-capable server serving both API and built frontend:

```bash
npm ci
npm run build
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

Build before starting Python so `/assets` is mounted. Use the hosting provider's configured port if required. The host must provide HTTPS and server-side secret storage. Set the public Firebase values before the frontend build; set Gemini and Firebase Admin credentials on the server. Add your final domain to Firebase Authentication's authorized domains and `FRONTEND_ORIGINS`.

Alternatively, host `dist` separately and set `VITE_API_URL` to the Python API's HTTPS origin before building. Add the frontend origin to `FRONTEND_ORIGINS`; do not use a wildcard. A frontend-only host such as GitHub Pages cannot run the Python backend.

No hosting subscription or paid plan was created. Free hosting availability and idle limits depend on the provider; local development works without purchasing a host. Keep Firebase and Gemini on eligible no-billing configurations if zero spending is required. Code caps reduce usage but cannot override your provider billing settings.

## Returning to the original version

Switch back to `main` in a clean working tree and reinstall its dependencies using its original instructions. Your original deployed planner is unaffected by tests in this branch. Do not discard local changes or replace exports to switch branches.
