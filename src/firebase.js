import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAShkAktt6ojBREBVpFOfnXGxnISIAhEf4",
  authDomain: "roomieai-ce8e0.firebaseapp.com",
  projectId: "roomieai-ce8e0",
  storageBucket: "roomieai-ce8e0.firebasestorage.app",
  messagingSenderId: "8157786633",
  appId: "1:8157786633:web:7e55511eba434f4c4bbed8",
  measurementId: "G-VSEED17YTY"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Firestore database
export const db = getFirestore(app);
