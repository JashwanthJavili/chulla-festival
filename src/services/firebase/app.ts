import { initializeApp } from 'firebase/app';

/**
 * Connects the site to the Firebase project. These values identify the project and are public by design;
 * access to data is controlled by `firestore.rules` and the server function, not by hiding them.
 */
export const firebaseApp = initializeApp({
  apiKey: 'AIzaSyCEtSN7OkVg2M9uB7-HPNNZf-UI23OpzhI',
  authDomain: 'forseva-21d12.firebaseapp.com',
  projectId: 'forseva-21d12',
  storageBucket: 'forseva-21d12.firebasestorage.app',
  messagingSenderId: '137497887223',
  appId: '1:137497887223:web:948c24b11a74af47c76ef2',
});

/** True only in the build used for testing against the local Firebase emulators. */
export const usesEmulators = import.meta.env.MODE === 'emulator';
