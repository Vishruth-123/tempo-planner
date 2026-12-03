# Validation record

Checked December 2, 2026 on the DevDay remake branch.

## Passed

- `npm run build`: Vite production build succeeds.
- `npm test`: both frontend test files pass, covering scheduling, ambiguous dates, class recurrence, date ranges, validation, overlaps, and duplicate classes.
- `python -m unittest discover -s backend/tests -v`: 13 backend tests pass. Coverage includes unauthenticated access rejection, planner saves/revision conflicts, separate user documents, AI daily caps, task and class metadata, chat/image/PDF request handling, invalid/oversized uploads, missing configuration, and quota errors without retries.
- The new `src/index.css` matches the original `app/globals.css` byte for byte.
- Browser smoke check: sample planner opens; month/week views render; task and goal editors open and save in demo mode; schedule import opens and manual class review shows day/time/room/professor fields.
- Secret paths are excluded from Git; only placeholder environment examples are included.

## Not claimed as verified

- Real Google sign-in, Firestore persistence/transactions, and Gemini extraction require your Firebase project and API key. Tests use controlled fake external services; they do not prove real credentials, provider quotas, or model accuracy.
- Browser checks used the frontend preview without configured credentials. Its connection status was unavailable. Follow SETUP.md to start both servers locally and check the real API connection.
- No pixel-by-pixel screenshot comparison or full cross-browser/accessibility audit was performed. Styles and feature markup were carried over; this is not a redesign.
- Existing production data was not migrated and the new Python app was not deployed. The old live site is unchanged.

## Your final acceptance checks

1. Sign in, create a task, reload, and verify it is saved. Check the Completed filter after marking it done.
2. Open a second tab, change the planner in the first, then try saving stale data in the second; verify it asks you to reload.
3. Ask a general question; confirm no calendar entry appears. Ask for an AIS meeting at 7pm in ECSW 2.210; confirm it asks for the missing date/duration and shows a structured review.
4. Upload an event screenshot; review extracted details and save once. A quota/error response must never create an event.
5. Upload your actual schedule PDF; review every weekday, time, semester date, room and professor. Import and click a class. Reimport the same schedule to check duplicate handling.
6. Create a goal, find time, update a milestone, change preferences, and export your planner.
7. Check overdue/near-deadline reminders. These remain in-app reminders, not email or background push notifications.
