
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCkZY4nGcp1-L9GNmbkzzIDF0XxYrGpvXk",
  authDomain: "hsepro77.firebaseapp.com",
  projectId: "hsepro77",
  storageBucket: "hsepro77.firebasestorage.app",
  messagingSenderId: "820900132074",
  appId: "1:820900132074:web:ffdc858021d45ecdf0d393",
  measurementId: "G-5ZJ0XKPBC2"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };
