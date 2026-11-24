
import { auth } from "./firebase.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";

// Verificar se o utilizador está autenticado
onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  // Mostrar o nome do utilizador
  const userName = document.getElementById("userName");

  if (userName) {
    userName.textContent = user.displayName || user.email;
  }
});

// Terminar sessão
const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
  logoutButton.addEventListener("click", async () => {
    try {
      await signOut(auth);
      window.location.href = "login.html";
    } catch (error) {
      alert("Erro ao terminar sessão: " + error.message);
    }
  });
}

// Controlar o botão do menu
const menuToggle = document.getElementById("menuToggle");

menuToggle.addEventListener("click", () => {
    document.body.classList.toggle("menu-open");
});

// Fechar o menu ao selecionar uma opção
const menuLinks = document.querySelectorAll(".sidebar-nav a");

menuLinks.forEach(link => {
    link.addEventListener("click", () => {
        document.body.classList.remove("menu-open");
    });
});

// Destacar a opção selecionada
menuLinks.forEach(link => {
    link.addEventListener("click", () => {
        menuLinks.forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");
    });
});

