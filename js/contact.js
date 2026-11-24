
import { db } from "./firebase.js";

import {
    collection,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

const contactForm = document.getElementById("contactForm");

if (contactForm) {

    contactForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const nome = document.getElementById("nome").value.trim();
        const email = document.getElementById("email").value.trim();
        const assunto = document.getElementById("assunto").value.trim();
        const mensagem = document.getElementById("mensagem").value.trim();

        try {

            await addDoc(collection(db, "contactMessages"), {
                nome: nome,
                email: email,
                assunto: assunto,
                mensagem: mensagem,
                data: serverTimestamp()
            });

            alert("Mensagem enviada com sucesso!");

            contactForm.reset();

        } catch (error) {

            console.error("Erro ao enviar mensagem:", error);

            alert("Não foi possível enviar a mensagem. Tenta novamente.");

        }

    });

}
