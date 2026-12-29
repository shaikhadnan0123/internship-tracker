/// <reference types="vite/client" />
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = (typeof window !== "undefined" && (window as any).FIREBASE_CONFIG) || {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCefod-7oWmM185JINXeC7lzvt921NvizE",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "intern-tracker-dev.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "intern-tracker-dev",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "intern-tracker-dev.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "129789603460",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:129789603460:web:a5876c547b1380b2205cd1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Auth & Firestore services
export const auth = getAuth(app);
export const db = getFirestore(app);

// secureFetch: Automatically attaches Firebase Auth ID Token to outgoing requests
export async function secureFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const buildHeaders = async (forceRefresh = false): Promise<Headers> => {
    const headers = new Headers(options.headers || {});
    if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }
    try {
      await auth.authStateReady();
      const user = auth.currentUser;
      if (user) {
        const idToken = await user.getIdToken(forceRefresh);
        headers.set('Authorization', `Bearer ${idToken}`);
      }
    } catch (err) {
      console.error("Failed to append Firebase Auth ID token to request headers:", err);
    }
    return headers;
  };

  const headers = await buildHeaders(false);
  const response = await fetch(url, { ...options, headers });

  if (response.status === 401 && auth.currentUser) {
    const retryHeaders = await buildHeaders(true);
    if (retryHeaders.has('Authorization')) {
      return fetch(url, { ...options, headers: retryHeaders });
    }
  }

  return response;
}
