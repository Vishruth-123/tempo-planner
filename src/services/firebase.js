// These are public Firebase web settings, NOT your private service-account key.
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
export const auth = Object.values(config).every(Boolean)
  ? getAuth(initializeApp(config))
  : null;
export async function signIn() {
  if (!auth)
    throw new Error(
      "Add the Firebase web settings to the root .env file and restart Vite. See docs/SETUP.md.",
    );
  return signInWithPopup(auth, new GoogleAuthProvider());
}
