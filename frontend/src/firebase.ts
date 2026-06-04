import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Firebase client config - connected to photo-museum-2026-suni project
// which has an active Firestore database
const firebaseConfig = {
  apiKey: "AIzaSyBmNYUoVlEcweN0Br7yGelqldzPtuf5tlg",
  authDomain: "photo-museum-2026-suni.firebaseapp.com",
  projectId: "photo-museum-2026-suni",
  storageBucket: "photo-museum-2026-suni.firebasestorage.app",
  messagingSenderId: "435665377986",
  appId: "1:435665377986:web:429331afe779f2dcacb95b"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
