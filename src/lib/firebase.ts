import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
    apiKey: "AIzaSyBHg4SATf6VzvWIcqC7ZeWqcF8XM82q6us",
    authDomain: "nuloo-1e0a0.firebaseapp.com",
    projectId: "nuloo-1e0a0",
    storageBucket: "nuloo-1e0a0.firebasestorage.app",
    messagingSenderId: "706202443885",
    appId: "1:706202443885:web:f2e2215d8beecb99ffdf64",
    measurementId: "G-16NGL5RZWY"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

let analytics;
if (typeof window !== "undefined") {
    isSupported().then((yes) => {
        if (yes) {
            analytics = getAnalytics(app);
        }
    });
}

export { app, auth, db, storage, analytics };
