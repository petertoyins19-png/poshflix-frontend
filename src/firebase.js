
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCn1fZilaE6FS-ikBqMnM2z5HvEtY6JCgI",
  authDomain: "poshfli.firebaseapp.com",
  projectId: "poshfli",
  storageBucket: "poshfli.firebasestorage.app",
  messagingSenderId: "172535391158",
  appId: "1:172535391158:web:1320e80c778cca786dd717"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
