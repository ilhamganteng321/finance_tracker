// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import {getFirestore} from 'firebase/firestore';
import {getAuth} from 'firebase/auth';

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCzmi_WABlZ8fHdg_XFtyY_DcxpPBOtQdA",
  authDomain: "personal-finance-d5778.firebaseapp.com",
  projectId: "personal-finance-d5778",
  storageBucket: "personal-finance-d5778.firebasestorage.app",
  messagingSenderId: "144770810789",
  appId: "1:144770810789:web:c164084b897fe18c681e4c",
  measurementId: "G-MZGV1CSFCV"
};

const app = initializeApp(firebaseConfig);
// Initialize Firebase
export const db = getFirestore(app);
export const auth = getAuth(app);

export default app;

