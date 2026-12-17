import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
    apiKey: "AIzaSyC1hkmZXS4QclldwNnZrQtUgtH8X_Idcco",
    authDomain: "hmedicare-bc719.firebaseapp.com",
    projectId: "hmedicare-bc719",
    storageBucket: "hmedicare-bc719.firebasestorage.app",
    messagingSenderId: "1029013985531",
    appId: "1:1029013985531:web:f9ed01a91168cb9b3d785e",
    measurementId: "G-HC9H61X02T"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export { app, auth };
export default app;
