
import { auth } from "./firebase.js";

import {
  signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
console.log("LOGIN A FUNCIONAR");

const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  console.log("BOTÃO ENTRAR FOI CLICADO");


  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  try {
    await signInWithEmailAndPassword(auth, email, password);

    alert("Início de sessão realizado com sucesso!");

    window.location.href = "dashboard.html";

  } catch (error) {
    if (
      error.code === "auth/invalid-credential" ||
      error.code === "auth/user-not-found" ||
      error.code === "auth/wrong-password"
    ) {
      alert("Email ou palavra-passe incorretos.");
    } else {
      alert("Erro ao iniciar sessão: " + error.message);
    }
  }
});
