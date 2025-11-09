/**
 * Real-time updates with Firestore
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, onSnapshot, query, where } from 'firebase/firestore';

// Firebase config (obtener de Google Cloud Console)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

let app: any = null;
let db: any = null;

export function initializeFirebase() {
  if (!app) {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);
  }
  return db;
}

export function subscribeToUpdates(userId: string, callback: (updates: any[]) => void) {
  const db = initializeFirebase();
  const updatesRef = collection(db, `users/${userId}/real_time_updates`);
  const q = query(updatesRef, where('read', '==', false));

  return onSnapshot(q, (snapshot) => {
    const updates: any[] = [];
    snapshot.docChanges().forEach((change) => {
      if (change.type === 'added') {
        updates.push({
          id: change.doc.id,
          ...change.doc.data()
        });
      }
    });

    if (updates.length > 0) {
      callback(updates);
    }
  });
}

export function subscribeToAnalytics(callback: (metrics: any) => void) {
  const db = initializeFirebase();
  const metricsRef = collection(db, 'analytics');

  return onSnapshot(metricsRef, (snapshot) => {
    snapshot.docChanges().forEach((change) => {
      if (change.type === 'modified' || change.type === 'added') {
        callback({
          id: change.doc.id,
          ...change.doc.data()
        });
      }
    });
  });
}
