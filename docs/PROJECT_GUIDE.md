# Understand and edit Tempo

## The presentation explanation

“Tempo has a React frontend and a Python FastAPI backend, like our DevDay workshop. React displays the calendar and collects input. FastAPI checks the signed-in user and validates requests. Firebase stores each user's planner. Gemini interprets chat, screenshots, and schedule PDFs. The user reviews extracted information before saving it. Normal code—not Gemini—checks dates, collisions, and available work sessions.”

## Where to edit

| Change                                            | File                                                  |
| ------------------------------------------------- | ----------------------------------------------------- |
| Colors, spacing, fonts, responsive layout         | `src/index.css`                                       |
| Calendar month/week rendering                     | `src/components/CalendarView.jsx`                     |
| Main state, saving, demo data, scheduling actions | `src/App.jsx`                                         |
| Chat messages, image upload, draft review         | `src/components/AssistantPanel.jsx`                   |
| PDF selection and extracted class review          | `src/components/ScheduleImport.jsx`                   |
| Class location, dates, professor display          | `src/components/ClassDetails.jsx`                     |
| Task list and side panel                          | `TaskList.jsx`, `TodoPanel.jsx` in components         |
| Task inputs                                       | `src/components/TaskForm.jsx`                         |
| Goals and milestone controls                      | `GoalsView.jsx`, `GoalForm.jsx`, `GoalHighlights.jsx` |
| Planning hours and export                         | `src/components/PreferencesForm.jsx`                  |
| Available-slot and overlap rules                  | `src/data/planner.js`                                 |
| Recurring class dates and duplicate detection     | `src/data/schedule.js`                                |
| Frontend task validation                          | `src/data/tasks.js`                                   |
| Public Firebase settings and sign-in              | `src/services/firebase.js`                            |
| Attaching sign-in tokens to requests              | `src/services/api.js`                                 |
| Assistant behavior and extraction instructions    | `backend/prompts.py`                                  |
| Gemini model/network/error handling               | `backend/gemini_service.py`                           |
| Server validation and data fields                 | `backend/models.py`                                   |
| Database saves and AI request caps                | `backend/firebase_service.py`                         |

The `src` folders mirror DevDay's components/context/data/services split. The backend adds a small `routes` folder because Tempo has three separate API responsibilities. Files use ordinary imports and functions. No dependency injection framework beyond FastAPI's built-in `Depends` is involved.

## A task from typing to storage

1. `AssistantPanel` sends the message, recent conversation, and limited planner context through `apiFetch`.
2. `apiFetch` attaches the Firebase ID token. The API verifies it to determine the user; it does not trust a user ID supplied in the message.
3. FastAPI validates the request, checks the daily allowance, and calls Gemini.
4. Gemini returns a normal answer, a clarification, or a structured task/event draft. Pydantic checks its shape. A normal answer does not become a calendar event.
5. A draft opens the existing review form. Missing dates/times must be supplied. The frontend checks collisions and finds a work session if requested.
6. Saving sends the full planner and its revision to `/api/state`. A Firestore transaction refuses stale revisions so two tabs cannot silently overwrite one another.

For “AIS meeting at 7pm at ECSW 2.210”, the assistant should separate title, time, and location, then ask for the missing date. AI output is not guaranteed: validation and review exist for that reason.

## Schedule uploading

The browser sends the selected PDF to `/api/schedule-import`. Gemini extracts class names, days, times, professor, room, and dates. The review screen lets the user correct these fields and supply semester dates. Import expands each meeting day into a recurring block, detects duplicates, and saves approved blocks. Clicking a class displays its details. Original PDF/image bytes are not stored in Firestore.

## Vocabulary

- **Component:** a function rendering one part of the interface.
- **State:** the current planner React uses to render the screen.
- **API route:** a URL the frontend calls to ask the backend for work.
- **Schema:** rules for the fields a request or response must contain.
- **Token:** Firebase's signed proof that the user signed in.
- **Transaction:** a database operation that checks and writes together safely.
- **Environment variable:** configuration supplied outside source code, such as an API key.

When adding a field, update the Python model, relevant frontend schema, form, and display together. Keep credentials out of `src`; everything in the browser bundle is public.
