# Tempo
This is a Calendar planner that takes your messy and unorganized reminders and turns them into an organized calendar so you stay on top of your work!

## Work in Progress

## Schedule PDF import
Use **Upload schedule PDF** below the calendar. Choose a PDF (up to 5 MB), then select **Read schedule**. This sends the document to Google Gemini. The original PDF is not stored by Tempo. Review and correct class names, weekdays, times, semester dates, locations, and professors before choosing **Add to calendar**. Missing fields are left blank; TBA/asynchronous entries require manual review. Duplicate meetings are skipped, and overlaps require acknowledgement.

Click a class in either calendar view to see its details. Imported classes repeat weekly only between their first and last dates. Holidays and individual canceled meetings are not inferred. All meeting times use the device's timezone; use the campus timezone when importing and viewing your schedule.

The server needs `GEMINI_API_KEY` and optionally `GEMINI_MODEL` (default `gemini-2.5-flash`). Local secrets belong in the ignored `.dev.vars`; hosted secrets must be configured separately. Import uses the same Gemini credentials as chat. No database migration is needed for this feature; class details live in the existing planner JSON.

Checks: `node --experimental-strip-types tests/schedule.test.ts` and `node --experimental-strip-types tests/planner.test.ts`. Extraction tests use mocked Gemini responses; an actual PDF and working API key are needed for a live extraction check.
