import { auth } from "./firebase.js";

import {
  createUserWithEmailAndPassword,
  updateProfile
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";

const registerForm = document.getElementById("registerForm");

console.log("REGISTER.JS CARREGADO!");

console.log("Formulário encontrado:", registerForm);

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  console.log("BOTÃO CRIAR CONTA FOI CLICADO!");

  const name = document.getElementById("nome").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  if (password !== confirmPassword) {
    alert("As palavras-passe não coincidem!");
    return;
  }

  if (password.length < 6) {
    alert("A palavra-passe deve ter pelo menos 6 caracteres.");
    return;
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    await updateProfile(userCredential.user, {
      displayName: name
    });

    alert("Conta criada com sucesso!");

    window.location.href = "login.html";

  } catch (error) {
    alert("Erro ao criar conta: " + error.message);
  }
});
