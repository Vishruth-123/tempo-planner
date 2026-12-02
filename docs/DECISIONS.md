# Technical decision log

Scope: every deliberate architecture, dependency, data, UI, operational, and testing choice in this remake. This describes the decisions a student should be able to explain; it is not a private reasoning transcript. Baseline: Tempo commit f2c46f3 and the default branch of hackutd/DevDay-2026 inspected during this migration.

## Stack and file organization

| Decision                                        | Why we made it / what it means                                                                                             | Tradeoff or alternative                                                                                                                                                                           |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React                                           | Keep the existing interactive UI and reusable components; matches DevDay.                                                  | We still manage component state; React does not save data itself.                                                                                                                                 |
| JavaScript + JSX                                | Match the workshop and remove TypeScript syntax from files students edit.                                                  | Fewer editor type checks. Runtime schemas and tests remain. TypeScript was used once to translate the old code, then removed from dependencies.                                                   |
| Vite                                            | Same frontend development/build workflow as DevDay; no server-rendered framework needed for this planner.                  | Both frontend and Python backend run during development.                                                                                                                                          |
| FastAPI + Python                                | Match DevDay's backend language and route style. Python functions receive requests and return JSON.                        | The original Cloudflare Worker host cannot directly run this server.                                                                                                                              |
| Firebase Firestore                              | Matches DevDay's storage provider; durable data across computers without administering a database.                         | Requires a Firebase project and private server credentials, and has quotas. SQLite would simplify local setup but would require persistent hosting storage and additional account infrastructure. |
| Firebase Authentication with Google             | Replace hosting-specific ChatGPT sign-in while retaining real account isolation.                                           | Users must sign in again and migrate data. We do not copy DevDay's unverified random user-ID approach.                                                                                            |
| Root src/ and backend/                          | Match DevDay's layout, instead of adding a monorepo framework or nested frontend build system.                             | Two dependency files: package.json and backend/requirements.txt.                                                                                                                                  |
| Named components                                | CalendarView, TodoPanel, TaskList, GoalsView, AssistantPanel, ScheduleImport, and separate forms keep edits local.         | App still coordinates shared planner state and callbacks; this is easier here than introducing Redux or a generic state framework.                                                                |
| src/context/AuthContext.jsx                     | React context shares only sign-in readiness/user across the app.                                                           | Planner state remains in App; no unnecessary global store.                                                                                                                                        |
| src/services/api.js                             | One place attaches the verified Firebase token and chooses the API origin; mirrors DevDay.                                 | Components still handle their own loading/error state.                                                                                                                                            |
| src/data/                                       | Groups scheduling rules and validation, comparable to DevDay's data directory.                                             | These files include pure functions as well as data definitions; the file guide calls this out.                                                                                                    |
| Separate backend routes/services/models/prompts | Each file has a single teaching purpose: URL handling, provider/storage operations, validation, or assistant instructions. | Slightly more files than DevDay's single main.py; avoids a hard-to-edit giant backend.                                                                                                            |

## Dependencies (each direct dependency)

| Dependency                  | Purpose / reason                                                                                                                               |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| react, react-dom            | Components/state and mounting React into index.html. Retain the baseline versions.                                                             |
| lucide-react                | Preserve existing icons exactly. No new icon system.                                                                                           |
| zod                         | Retain existing browser form/draft/class validation. Safer and clearer than hand-rewriting every validation rule during a framework migration. |
| firebase                    | Official browser SDK for Google sign-in and ID tokens. The browser does not directly access Firestore.                                         |
| vite, @vitejs/plugin-react  | Local frontend server and production build, with React support.                                                                                |
| prettier (development only) | Readable, consistently formatted JavaScript/JSX. No runtime role.                                                                              |
| fastapi                     | API routes, dependencies, validation integration, and generated /docs.                                                                         |
| uvicorn                     | Runs the Python web server. FastAPI describes the app; Uvicorn listens for HTTP requests.                                                      |
| pydantic                    | Validates API input and Gemini output with readable Python classes.                                                                            |
| python-dotenv               | Loads backend/.env locally; keeps configuration out of source.                                                                                 |
| requests                    | A simple, explicit HTTP POST to Gemini. DevDay already uses it. We avoid adding a Gemini SDK on top of this single API call.                   |
| firebase-admin              | Official server SDK for ID-token verification and Firestore operations.                                                                        |
| httpx (test dependency)     | Required by FastAPI's TestClient. It is not the Gemini client.                                                                                 |

Python packages use explicit versions; npm's lockfile fixes the installed dependency tree. Indirect dependencies are installed by these packages, not separate design choices. No ElevenLabs, voice transcription, paid search, Docker, ORM, Cloudflare bindings, Next.js/Vinext, UI framework replacement, or background-job system is needed. Removed unused starter packages instead of carrying chart/carousel libraries into a planner that never uses them.

## UI and preserved behavior

- The old global CSS is copied byte-for-byte, including fonts, breakpoints, colors, spacing, and calendar styles. JSX is moved into components rather than redesigned.
- Month/week calendar, task completion, deadlines, work reservations, goals/milestones, preferences, export, demo mode, and reminder behavior remain.
- Sign in retains its existing label/style, but opens Firebase Google authentication. This is the necessary integration change, not a screen redesign.
- Events stay distinct from deadline tasks. They reserve their start time/duration and retain location/notes. They do not become overdue homework. Work scheduling checks events, classes, and existing sessions.
- Weekly classes retain course code, room, professor, times, and semester dates. Tuesday/Thursday interpretation is explicit in the extraction prompt. Unknown values require review. Duplicate detection and overlap acknowledgement remain.
- React state is enough for an unfinished chat and draft. Chat history clears on reload, as before. We did not add persistent conversational memory or imply that it exists.
- In-app reminders remain in-app. There is no email/push delivery while the website is closed; such delivery would need an additional service and design.
- Dates remain local-device dates/times. Do not change the device timezone while expecting campus events to automatically convert; timezone migration is outside this UI-preserving remake.

## Data and API design

- Keep the existing planner JSON shape (tasks, blocks, goals, settings). This preserves features and enables migration without remapping every record. Firestore stores one planner document per verified UID, rather than separate collections for every task. For this scale it is easy to explain; complex querying would later justify normalization.
- A revision number prevents accidental overwrites from two tabs. A Firestore transaction reads the current revision and only saves a matching update; otherwise HTTP 409 tells the user to reload.
- The backend derives UID from a verified Firebase ID token, never from an editable request body or localStorage ID. Firestore browser rules deny direct access. Server credentials remain private.
- Existing endpoint paths are retained: GET/PUT /api/state, GET/POST /api/assistant, POST /api/schedule-import. Keeping the contract reduces frontend changes.
- Raw PDF upload is retained instead of multipart: only one document is needed and the existing UI already sends its bytes. No python-multipart dependency is necessary.
- Size limits bound memory/provider input: request 6 MB, image 4 MB, PDF 5 MB, message 3,000 characters, saved planner 500 KB. API schemas also cap array lengths and field sizes.
- Browser and server both validate. Browser checks give quick feedback; server checks enforce rules even when someone bypasses the UI. Gemini output is untrusted and passes Pydantic validation before being returned as a draft.
- API errors return {error: message}, matching the UI. Internal credentials/upstream bodies are never echoed. API responses use no-store so authenticated planner data is not cached as a shared response.
- Explicit allowed frontend origins replace DevDay's wildcard CORS. Vite proxies /api locally. A production FastAPI server can serve the built frontend on the same origin, avoiding another hosting service. CORS is not authentication; token verification still applies.
- Blocking HTTP/database calls run in regular FastAPI sync endpoints (threadpool); the async upload route explicitly runs provider/database work in a threadpool. This avoids blocking the event loop without introducing asynchronous SDKs.

## AI decisions

- Gemini remains the existing provider; no model training or custom LLM is required. GEMINI_MODEL is configurable because model availability and free quotas can change.
- Default model remains gemini-2.5-flash rather than silently adopting the workshop's model name. Verify availability in your own project. A model's name does not guarantee your API key is on a free billing tier.
- One provider request per action, no automatic retries, no paid fallback. Chat output is capped at 2,048 tokens; PDF output gets 8,192 because a full semester contains many rows. For the existing 2.5 family, thinkingBudget=0 controls unnecessary token use for simple extraction/conversation.
- General conversation returns chat/null; calendar requests return typed task/event drafts. Missing date/time/duration causes clarification. General questions never save a task just because a message was sent.
- Short conversation history, unfinished draft, device-local date/time, and a bounded calendar snapshot provide context. Computed availability is a suggestion, not an automatic calendar mutation.
- Screenshots and PDFs go inline to Gemini. No upload bucket is needed; original files are not stored by Tempo. Gemini's own data policies still apply.
- System prompts live in prompts.py so behavior is easy to edit. Document/image instructions are treated as untrusted. The assistant has no direct save/delete tools; users review and save through normal validated routes.
- A shared Firestore transaction caps chat/PDF usage at 30 requests per user/day and 200 site-wide/day (UTC). This preserves quota protection and extends it to PDFs. It cannot override provider limits or guarantee zero billing if the owner enables a paid plan.
- Usage counters contain only counts and keys. Old daily counter documents can be removed manually when no longer needed; no background cleanup infrastructure is added.

## Configuration, migration, testing

- Public VITE_FIREBASE_* settings go in root .env; secrets go only in backend/.env or host-provided server variables. .env.example files contain names/placeholders and are committed. Real environment and credential files are ignored.
- The Firebase service-account path is relative to backend/ unless absolute. This makes setup independent of the terminal's current directory.
- No implicit data move: ChatGPT IDs and Firebase UIDs are different. Export from the old planner, then use the provided import command for an empty target account. The importer refuses an existing planner and uses revision protection. Old data is not deleted.
- The remake is on a separate Git branch/PR. The existing live deployment remains intact because changing to FastAPI requires new hosting configuration. No claim of a deployed Python backend is made.
- Tests focus on behavior: recurrence, overlaps, validation, authentication boundaries, quota errors, and upload handling. Backend tests mock external services so they do not cost API quota or modify real data. Live Firebase/Gemini checks still require your own configuration.
- npm run build verifies the browser bundle. Python unittest exercises actual FastAPI routes through TestClient. Visual/browser checks verify preserved interface flows, but are not a guarantee that every screen is pixel-identical at every viewport.

References: [DevDay](https://github.com/hackutd/DevDay-2026), [Firebase ID verification](https://firebase.google.com/docs/auth/admin/verify-id-tokens), [Firebase Google sign-in](https://firebase.google.com/docs/auth/web/google-signin), [FastAPI testing](https://fastapi.tiangolo.com/tutorial/testing/), [FastAPI static files](https://fastapi.tiangolo.com/tutorial/static-files/).

### Final cleanup and checks

- Auth-dependent planner loads use an AbortController so an old account response cannot replace a newer account's state. Failed loads clear stale planner data.
- Original class/task/goal forms were separated into named components without changing their rendered fields. Unused imports and generated hosting files were removed to reduce what a beginner must read.
- Firebase transaction logic has separate tests for stale saves, user isolation, and per-user/site usage caps. These use an in-memory stand-in; actual Firebase atomicity still needs integration verification.
- Legacy `.dev.vars` files remain ignored even though this backend no longer reads them, preventing accidental commits when switching from the old project.
