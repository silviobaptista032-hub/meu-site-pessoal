
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

import { getStorage } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-storage.js";

// Configuração do Firebase
const firebaseConfig = {
    apiKey: "AIzaSyDIV_z7xkRp8Fit__8Y5765sMCjQex3KFQ",
    authDomain: "silvio-site-pessoal.firebaseapp.com",
    projectId: "silvio-site-pessoal",
    storageBucket: "silvio-site-pessoal.firebasestorage.app",
    messagingSenderId: "28754315900",
    appId: "1:28754315900:web:96b107dd979343019757f9",
    measurementId: "G-JNBFKFG455"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Inicializar serviços
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
