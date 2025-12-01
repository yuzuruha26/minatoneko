
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth, signInAnonymously } from "firebase/auth";

// User provided configuration
const firebaseConfig = {
  apiKey: "AIzaSyCaatIg7_OrkfN2xDUaTzHPmcg62M1wQdI",
  authDomain: "minatoneko-5dce6.firebaseapp.com",
  projectId: "minatoneko-5dce6",
  storageBucket: "minatoneko-5dce6.firebasestorage.app",
  messagingSenderId: "782417830132",
  appId: "1:782417830132:web:2197d509202bc202b77ea1"
};

let app;
let db: any;
let storage: any;
let auth: any;
let isConfigured = false;
let authPromise: Promise<any> = Promise.resolve();

try {
  // Initialize Firebase (Modular SDK)
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  storage = getStorage(app);
  auth = getAuth(app);
  
  // Start anonymous sign-in immediately
  authPromise = signInAnonymously(auth)
    .then((userCredential) => {
      console.log("Signed in anonymously:", userCredential.user.uid);
      return userCredential.user;
    })
    .catch((error) => {
      console.error("Anonymous sign-in failed:", error);
      // We don't throw here to allow the app to try running (e.g. if rules are public)
      return null;
    });

  isConfigured = true;
  console.log("Firebase initialized successfully (Modular SDK)");
} catch (error) {
  console.error("Firebase initialization failed:", error);
}

// Export a helper to wait for auth before data operations
export const waitForAuth = () => authPromise;

export { app, db, storage, auth, isConfigured };
