import { initializeApp, getApps } from "firebase/app";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getAuth, connectAuthEmulator } from "firebase/auth";

export const firebaseConfig = {
  apiKey: "AIzaSyBuiHQ82aH6Q76Ow3bc3EYICQlwOXJWidQ",
  authDomain: "sparkleplay-10c8b.firebaseapp.com",
  projectId: "sparkleplay-10c8b",
  storageBucket: "sparkleplay-10c8b.firebasestorage.app",
  messagingSenderId: "413578058656",
  appId: "1:413578058656:web:7e32b17dae5b37ff9662c5"
};

export const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

let emulatorsConnected = false;

if (
  !emulatorsConnected &&
  process.env.REACT_APP_USE_FIREBASE_EMULATOR === "true"
) {
  emulatorsConnected = true;
  const authHost =
    process.env.REACT_APP_AUTH_EMULATOR_HOST || "http://127.0.0.1:9099";
  const firestoreHost =
    process.env.REACT_APP_FIRESTORE_EMULATOR_HOST || "127.0.0.1";
  const firestorePort = Number(
    process.env.REACT_APP_FIRESTORE_EMULATOR_PORT || 8080
  );

  connectAuthEmulator(auth, authHost, { disableWarnings: true });
  connectFirestoreEmulator(db, firestoreHost, firestorePort);
}
