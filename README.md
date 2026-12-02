# Tempo

A student planner with an AI assistant, schedule PDF uploading, a to-do list, and goals. This remake follows [HackUTD DevDay 2026](https://github.com/hackutd/DevDay-2026): **React + Vite frontend, Python + FastAPI backend, Firebase storage**.

The original calendar styling, layout, fonts, colors, and feature markup are preserved. ChatGPT-specific hosting/authentication has been replaced with Firebase Google sign-in behind the existing **Sign in** link. The existing published Tempo site stays on the original branch while this migration is reviewed.

Start here:

- [Setup instructions](docs/SETUP.md): Windows/macOS commands, every environment variable, Firebase setup, and verification.
- [Technical decision log](docs/DECISIONS.md): what was chosen, why, alternatives, and tradeoffs.
- [File guide and presentation walkthrough](docs/PROJECT_GUIDE.md): where to edit each feature and how requests flow.
- [Migration and deployment](docs/MIGRATION.md): move existing data safely and understand hosting changes.
- [Validation record](docs/VALIDATION.md): what was tested and what still requires your credentials.

## Project layout

```text
src/
  main.jsx              # Starts React
  App.jsx               # Connects planner state and feature components
  index.css             # Original Tempo styles
  components/           # Calendar, tasks, goals, chat, upload, individual forms
  context/              # Firebase sign-in state shared through React
  services/             # API requests and Firebase browser configuration
  data/                 # Planner rules, validation, calendar/date helpers
backend/
  main.py               # Starts FastAPI and registers routes
  config.py             # Reads backend/.env
  models.py             # Validates requests and AI responses
  firebase_service.py   # Verified identity, saves, conflict checks, usage caps
  gemini_service.py     # Gemini HTTP requests and image/PDF processing
  prompts.py            # Editable assistant instructions
  routes/               # Planner, assistant, schedule endpoints
  tests/                # Backend tests with fake external services
  import_planner.py     # Import an old export into an empty account
  requirements.txt
  .env.example
tests/                  # Frontend scheduling regression tests
.env.example            # Public frontend settings only
vite.config.js
```

## Run locally

See [SETUP.md](docs/SETUP.md) first to configure Firebase and Gemini. Then use two terminals from the repository root:

```bash
# Terminal 1, with your Python virtual environment activated
python -m uvicorn backend.main:app --reload --port 8000
```

```bash
# Terminal 2
npm ci
npm run dev
```

Open the URL Vite prints (normally `http://localhost:5173`). `/docs` on the Python server documents the API. Without keys, you can still explore the sample planner; it never saves demo data to your account.

## Checks

```bash
npm test
npm run build
python -m unittest discover -s backend/tests -v
```

No Docker, TypeScript compilation, Next.js/Vinext, Cloudflare runtime, ORM, background job system, or paid voice API is required. Firebase and Gemini still have quotas; keeping a project free is an account/billing choice, not a promise this code can enforce. Reminders remain in-app only.
