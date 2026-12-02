// All browser-to-backend requests pass through this file, as in DevDay.
import { auth } from "./firebase.js";
const API_URL = import.meta.env.VITE_API_URL || "";
export async function apiFetch(path, options = {}) {
  if (auth) await auth.authStateReady();
  const headers = new Headers(options.headers);
  if (auth?.currentUser)
    headers.set(
      "Authorization",
      "Bearer " + (await auth.currentUser.getIdToken()),
    );
  return fetch(API_URL + path, { ...options, headers });
}
