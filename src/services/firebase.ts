import { initializeApp } from 'firebase/app';

/**
 * Connects the site to the Firebase project. These values identify the project and are public by design;
 * access to data is controlled by Firestore security rules, not by hiding them.
 * The database is not connected yet: registrations still use the in-browser mock database.
 */
export const firebaseApp = initializeApp({
  apiKey: 'AIzaSyCEtSN7OkVg2M9uB7-HPNNZf-UI23OpzhI',
  authDomain: 'forseva-21d12.firebaseapp.com',
  projectId: 'forseva-21d12',
  storageBucket: 'forseva-21d12.firebasestorage.app',
  messagingSenderId: '137497887223',
  appId: '1:137497887223:web:948c24b11a74af47c76ef2',
});
