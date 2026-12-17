
import { initializeApp } from
"https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";

import { getAuth } from
"https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import { getDatabase } from
"https://www.gstatic.com/firebasejs/12.6.0/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyAzCCUiUq1LVEk6WWLm-5Omj3KHgGlX05o",
    authDomain: "rps-arena-fcab8.firebaseapp.com",

    // Your Realtime Database URL
    databaseURL: "https://rps-arena-fcab8-default-rtdb.firebaseio.com/",

    projectId: "rps-arena-fcab8",
    storageBucket: "rps-arena-fcab8.firebasestorage.app",
    messagingSenderId: "224365843417",
    appId: "1:224365843417:web:bc19c53be5bf9db538ffc8"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getDatabase(app);
