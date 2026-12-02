# Tempo
This is a Calendar planner that takes your messy and unorganized reminders and turns them into an organized calendar so you stay on top of your work!

## Work in Progress

## Schedule PDF import
Use **Upload schedule PDF** below the calendar. Choose a PDF (up to 5 MB), then select **Read schedule**. This sends the document to Google Gemini. The original PDF is not stored by Tempo. Review and correct class names, weekdays, times, semester dates, locations, and professors before choosing **Add to calendar**. Missing fields are left blank; TBA/asynchronous entries require manual review. Duplicate meetings are skipped, and overlaps require acknowledgement.

Click a class in either calendar view to see its details. Imported classes repeat weekly only between their first and last dates. Holidays and individual canceled meetings are not inferred. All meeting times use the device's timezone; use the campus timezone when importing and viewing your schedule.

The server needs `GEMINI_API_KEY` and optionally `GEMINI_MODEL` (default `gemini-2.5-flash`). Local secrets belong in the ignored `.dev.vars`; hosted secrets must be configured separately. Import uses the same Gemini credentials as chat. No database migration is needed for this feature; class details live in the existing planner JSON.

Checks: `node --experimental-strip-types tests/schedule.test.ts` and `node --experimental-strip-types tests/planner.test.ts`. Extraction tests use mocked Gemini responses; an actual PDF and working API key are needed for a live extraction check.

## Conversational assistant and event screenshots
The chat panel separates general conversation from task/event drafts. It keeps the last eight messages plus the current draft as context, asks about missing dates, times, or duration, and accepts one PNG/JPEG/WebP image up to 4 MB per message. The paperclip chooses an image; it is sent only when **Send** is pressed. Images are not stored by Tempo or re-sent on follow-ups. Correct extracted information in chat or choose **Review & save**. Only saving the review form changes the calendar. Events have a location, notes, and duration; they block scheduling and are excluded from homework/overdue lists. Chat does not edit/delete existing items or create multiple/recurring events in one action. Chat history is browser memory and clears on reload.

When no API key is configured, chat explains how to connect instead of treating arbitrary messages as task names. A configured key does not prove the key/model works: the first real request verifies that. The server validates input, image signatures, Gemini's structured response, and saved event fields. Limits: 3,000 characters per user message, 2,048 maximum response tokens, one image, a bounded calendar snapshot, no automatic retries or paid fallback. Daily chat request caps are 30 per signed-in user and 200 for the whole site, resetting at midnight UTC. Gemini may enforce lower limits. Attempts that reach the provider count even when they fail. A small `assistant_usage` table is created automatically in D1; it contains counter keys and counts, never messages or images. These are chat caps; PDF schedule imports use their existing separate endpoint.

### Connect without enabling paid API usage
1. Use your existing Google AI Studio API key for a project on the **Free** tier. Do not enable/link paid billing just to use Tempo. Pricing and quotas are controlled by Google, not by the model name; Tempo cannot inspect your billing tier or guarantee zero charges for a key from a paid project.
2. For local development, create `.dev.vars` in the repository root with:
   ```dotenv
   GEMINI_API_KEY=your_key_here
   GEMINI_MODEL=gemini-2.5-flash
   ```
   Keep it ignored by Git (`git check-ignore .dev.vars` should print the path; `git ls-files .dev.vars` should print nothing). Restart `npm run dev` after changes.
3. For the hosted ChatGPT Site, configure **GEMINI_API_KEY** as a secret in its production environment settings and redeploy. The local `.dev.vars` file does not configure production. Never commit the key or enter it into the chatbot.
4. Sign in to Tempo, then test a general question, an AIS event with a follow-up date/duration, and a real event screenshot. If you reach a quota, wait for it to reset instead of enabling billing.

Google's free tier may use submitted content to improve its products. Only send images and schedule details you are comfortable sharing. Official references: https://ai.google.dev/gemini-api/docs/pricing and https://ai.google.dev/gemini-api/docs/rate-limits .

Run `node --experimental-strip-types --test tests/assistant.test.ts tests/planner.test.ts tests/schedule.test.ts` and `npx tsc --noEmit`. Assistant tests mock Gemini: they verify request construction, response handling, clarification, image validation, and event scheduling, not live model extraction quality. A working key and real screenshot are required to verify the full AI path.
