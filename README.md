# Tempo

**An AI student planner that builds your schedule for you!.**

Tempo puts classes, deadlines, and goals on one calendar. Tell the assistant what is coming up, or upload a schedule PDF or screenshot, and Tempo turns it into calendar entries you review before saving.

## Highlights

- **AI assistant:** add tasks and events in plain language or from a screenshot
- **Schedule import:** upload a class schedule PDF and get recurring class blocks
- **Smart scheduling:** open work sessions are found around your classes and events
- **One planner:** calendar, to-do list, deadlines, and goals in a single view

## Tech Stack

| Technology | Role | Why we chose it |
| --- | --- | --- |
| **React** | Frontend UI | A planner is mostly state: tasks, events, and sessions that must update the calendar instantly. React's component model lets each piece (calendar, task list, goals, chat) re-render on its own. |
| **Vite** | Build tool | Near-instant dev server and fast production builds, so iteration on the UI stays quick. |
| **Zod** | Client-side validation | Every form and AI-generated draft is checked in the browser before it reaches the server. |
| **FastAPI (Python)** | Backend API | Python is the natural home for AI and PDF work. FastAPI is fast, uses typed request models, and generates interactive API docs automatically. |
| **Pydantic** | Server-side validation | AI output is unpredictable, so every Gemini response is validated against a strict schema before it is returned to the app. |
| **Google Gemini** | AI engine | One multimodal model handles chat, screenshots, and PDFs through a single API, with fast responses and low cost. |
| **Firebase Authentication** | Sign-in | Google sign-in with signed ID tokens. We never store passwords, and the backend verifies the token on every request instead of trusting a client-sent user ID. |
| **Firebase Firestore** | Database | Each user's planner is stored as one document, which fits our data shape. Firestore transactions let us reject stale saves, so two open tabs can never overwrite each other, and there is no database server to run or maintain. |

## Architecture

```
React (Vite)  -->  FastAPI  -->  Firestore 
                      |
                      +-->  Gemini
```

1. The React app sends each request with the user's Firebase token.
2. FastAPI verifies the token, validates the request, and enforces a daily usage cap.
3. Gemini interprets the message, image, or PDF and returns a structured draft.
4. The user reviews the draft. Our own code, not the AI, checks dates, conflicts, and free time.
5. Saving writes to Firestore in a revision-checked transaction.

The AI can only propose entries. It has no ability to save or delete anything.


## Project Structure

```
src/        React app: components, context, services, scheduling logic
backend/    FastAPI app: routes, Gemini and Firebase services, prompts, models
docs/       Setup, technical decisions, migration, validation
tests/      Frontend scheduling tests
```
