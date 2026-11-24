import { auth, db } from "./firebase.js";
import {
    addDoc,
    collection,
    query,
    orderBy,
    deleteDoc,
    doc,
    onSnapshot,
    getDoc,
    setDoc,
    updateDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

import {
    onAuthStateChanged,
    signOut,
    sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import emailjs from "https://cdn.jsdelivr.net/npm/@emailjs/browser@4/+esm";

// ==========================================
// 1. ELEMENTOS HTML
// ==========================================

const listaMensagens = document.getElementById("listaMensagens");
const btnSair = document.getElementById("btnSair");
const btnAtualizar = document.getElementById("btnAtualizar");
const totalMensagens = document.getElementById("totalMensagens");
const mensagensNaoLidas = document.getElementById("mensagensNaoLidas");
const mensagensRespondidas = document.getElementById("mensagensRespondidas");
const pesquisarMensagens = document.getElementById("pesquisarMensagens");
const btnTema = document.getElementById("btnTema");

const contadorMensagens = document.getElementById("contadorMensagens");
const dataAtual = document.getElementById("dataAtual");
const ultimaMensagem = document.getElementById("ultimaMensagem");
const btnPesquisar = document.getElementById("btnPesquisar");

// Perfil do administrador
const nomeAdminConfig = document.getElementById("nomeAdminConfig");
const novoNomeAdmin = document.getElementById("novoNomeAdmin");
const btnGuardarPerfil = document.getElementById("btnGuardarPerfil");

const nomeAdminSidebar = document.querySelector(".perfil-admin h2");

// Configurações
const notificacoesAtivasInput = document.getElementById("notificacoesAtivas");
const btnAlterarSenha = document.getElementById("btnAlterarSenha");
const novaFotografiaAdmin = document.getElementById("novaFotografiaAdmin");
const btnDescarregarFoto = document.getElementById("btnDescarregarFoto");
const fotoAdminConfig = document.getElementById("fotoAdminConfig");
const btnAlterarPassword = document.getElementById("btnAlterarPassword");

const estadoConta = document.getElementById("estadoConta");
const ultimoAcesso = document.getElementById("ultimoAcesso");

const emailAdmin = document.getElementById("emailAdmin");
const verificacaoEmail = document.getElementById("verificacaoEmail");

const historicoAtividades = document.getElementById("historicoAtividades");
const btnExportarHistorico = document.getElementById("btnExportarHistorico");
const filtroAtividade = document.getElementById("filtroAtividade");

const ID_ADMIN = "yGHjjbHkTQZki5abMhU3HXdD4hM2";

// ==========================================
// 2. VARIÁVEIS
// ==========================================

let todasMensagens = [];
let cancelarEscutaMensagens = null;

let notificacoesAtivas =
    localStorage.getItem("notificacoesAdmin") !== "false";

// ==========================================
// 3. DATA ATUAL
// ==========================================

function atualizarDataAtual() {

    if (!dataAtual) return;

    const hoje = new Date();

    dataAtual.textContent = hoje.toLocaleDateString("pt-PT", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}

atualizarDataAtual();

// ==========================================
// 4. ESTILOS DAS NOTIFICAÇÕES
// ==========================================

const estiloNotificacao = document.createElement("style");

estiloNotificacao.textContent = `
    .notificacao-admin {
        position: fixed;
        top: 25px;
        right: 25px;
        z-index: 9999;
        background: #101f35;
        color: white;
        border-left: 5px solid #168cff;
        padding: 18px 24px;
        border-radius: 10px;
        box-shadow: 0 5px 25px rgba(0,0,0,0.3);
        font-family: Arial, sans-serif;
        animation: aparecerNotificacao 0.4s ease;
        max-width: 320px;
    }

    @keyframes aparecerNotificacao {
        from {
            opacity: 0;
            transform: translateX(30px);
        }

        to {
            opacity: 1;
            transform: translateX(0);
        }
    }

    @media (max-width: 480px) {
        .notificacao-admin {
            top: 10px;
            right: 10px;
            left: 10px;
            max-width: none;
        }
    }
`;

document.head.appendChild(estiloNotificacao);

// ==========================================
// 5. MOSTRAR NOTIFICAÇÕES
// ==========================================

function mostrarNotificacao(mensagem) {

    const notificacao = document.createElement("div");

    notificacao.className = "notificacao-admin";
    notificacao.setAttribute("role", "status");
    notificacao.textContent = "🔔 " + mensagem;

    document.body.appendChild(notificacao);

    setTimeout(() => {
        notificacao.remove();
    }, 5000);
}

// ==========================================
// 6. AUTENTICAÇÃO
// ==========================================


onAuthStateChanged(auth, async (user) => {

    if (!user || user.uid !== ID_ADMIN) {

        if (cancelarEscutaMensagens) {
            cancelarEscutaMensagens();
            cancelarEscutaMensagens = null;
        }

        window.location.href = "login.html";
        return;
    }

    if (cancelarEscutaMensagens) {
        cancelarEscutaMensagens();
    }

    escutarMensagens();
    carregarPerfil();
    atualizarEstadoConta();
    atualizarInformacoesConta();
    carregarHistoricoAtividades();

    // EVITAR REGISTOS REPETIDOS DE SESSÃO
    const chaveSessao = `sessaoRegistada_${user.uid}`;

    const ultimaSessaoRegistada =
        localStorage.getItem(chaveSessao);

    const inicioSessao = user.metadata.lastSignInTime;

    if (
        inicioSessao &&
        ultimaSessaoRegistada !== inicioSessao
    ) {
        await registarAtividade(
            "Sessão iniciada",
            "O administrador acedeu ao painel administrativo."
        );

        localStorage.setItem(chaveSessao, inicioSessao);
    }

});


// ==========================================
// 7. ESCUTAR MENSAGENS EM TEMPO REAL
// ==========================================

function escutarMensagens() {

    const consulta = query(
        collection(db, "contactMessages"),
        orderBy("data", "desc")
    );

    let primeiraCarga = true;

    cancelarEscutaMensagens = onSnapshot(
        consulta,

        (resultado) => {

            // Detetar novas mensagens
            if (!primeiraCarga) {

                resultado.docChanges().forEach((mudanca) => {

                    if (
                        mudanca.type === "added" &&
                        notificacoesAtivas
                    ) {

                        const novaMensagem = mudanca.doc.data();

                        mostrarNotificacao(
                            "Nova mensagem recebida de " +
                            (novaMensagem.nome || "Visitante")
                        );
                    }
                });
            }

            primeiraCarga = false;

            // Guardar mensagens
            todasMensagens = resultado.docs.map((documento) => ({
                ...documento.data(),
                id: documento.id
            }));

            // Atualizar estatísticas
            atualizarEstatisticas();

            // Atualizar lista
            atualizarListaMensagens();
        },

        (error) => {

            console.error(
                "Erro ao acompanhar mensagens:",
                error
            );

            if (listaMensagens) {
                listaMensagens.textContent =
                    "Não foi possível carregar as mensagens.";
            }
        }
    );
}

// ==========================================
// 8. ATUALIZAR ESTATÍSTICAS
// ==========================================

function atualizarEstatisticas() {

    const total = todasMensagens.length;

    const naoLidas = todasMensagens.filter(
    mensagem => mensagem.lida !== true
).length;

const respondidas = todasMensagens.filter(
    mensagem => mensagem.respondida === true
).length;

if (mensagensNaoLidas) {
    mensagensNaoLidas.textContent = naoLidas;
}

if (mensagensRespondidas) {
    mensagensRespondidas.textContent = respondidas;
}

    if (totalMensagens) {
        totalMensagens.textContent = total;
    }

    if (contadorMensagens) {
        contadorMensagens.textContent = total;
    }

    // Última mensagem
    if (ultimaMensagem) {

        if (total > 0) {

            const data = todasMensagens[0].data;

            if (data && typeof data.toDate === "function") {

                const dataFormatada = data.toDate();

                const dia = dataFormatada.toLocaleDateString("pt-PT");

                const hora = dataFormatada.toLocaleTimeString("pt-PT", {
                    hour: "2-digit",
                    minute: "2-digit"
                });

                ultimaMensagem.textContent =
                    dia + " às " + hora;

            } else {

                ultimaMensagem.textContent = "Data indisponível";
            }

        } else {

            ultimaMensagem.textContent = "Sem mensagens";
        }
    }
}

// ==========================================
// 9. PESQUISAR MENSAGENS
// ==========================================

function atualizarListaMensagens() {

    const termo = pesquisarMensagens
        ? pesquisarMensagens.value.toLowerCase().trim()
        : "";

    const mensagensFiltradas = todasMensagens.filter((mensagem) => {

        const nome = String(mensagem.nome || "").toLowerCase();
        const email = String(mensagem.email || "").toLowerCase();
        const assunto = String(mensagem.assunto || "").toLowerCase();
        const texto = String(mensagem.mensagem || "").toLowerCase();

        return (
            nome.includes(termo) ||
            email.includes(termo) ||
            assunto.includes(termo) ||
            texto.includes(termo)
        );
    });

    mostrarMensagens(mensagensFiltradas);
}

// ==========================================
// 10. MOSTRAR MENSAGENS
// ==========================================

function mostrarMensagens(mensagens) {

    if (!listaMensagens) return;

    listaMensagens.innerHTML = "";

    if (mensagens.length === 0) {

        listaMensagens.textContent =
            "Nenhuma mensagem encontrada.";

        return;
    }

    mensagens.forEach((mensagem) => {

        // Cartão principal
        const cartao = document.createElement("div");
        cartao.className = "mensagem-card";

        // Inicial do remetente
        const nomeRemetente = mensagem.nome || "Visitante";

        cartao.setAttribute(
            "data-inicial",
            nomeRemetente.charAt(0).toUpperCase()
        );

        // Conteúdo da mensagem
        const conteudo = document.createElement("div");
        conteudo.className = "mensagem-conteudo";

        // Indicadores de estado
const estados = document.createElement("div");
estados.className = "mensagem-estados";

const estadoLeitura = document.createElement("span");

estadoLeitura.textContent = mensagem.lida
    ? "🔵 Lida"
    : "🔴 Não lida";

estadoLeitura.className = mensagem.lida
    ? "estado-lida"
    : "estado-nao-lida";

const estadoResposta = document.createElement("span");

estadoResposta.textContent = mensagem.respondida
    ? "🟢 Respondida"
    : "🟡 Não respondida";

estadoResposta.className = mensagem.respondida
    ? "estado-respondida"
    : "estado-nao-respondida";

estados.append(
    estadoLeitura,
    estadoResposta
);

        // Nome
        const nome = document.createElement("h4");
        nome.textContent = nomeRemetente;

        // Email
        const email = document.createElement("p");
        email.textContent = "✉ " + (mensagem.email || "");

        // Assunto
        const assunto = document.createElement("p");
        assunto.textContent = "Assunto: " + (mensagem.assunto || "");

        // Texto
        const texto = document.createElement("p");
        texto.textContent = mensagem.mensagem || "";

        // Data
        const data = document.createElement("small");

        if (mensagem.data && typeof mensagem.data.toDate === "function") {

            data.textContent =
                "📅 " +
                mensagem.data.toDate().toLocaleString("pt-PT");

        } else {

            data.textContent = "Data indisponível";
        }

        // Organizar conteúdo
        conteudo.append(
        nome,
        estados,
        email,
        assunto,
        texto
        );

        // Área de ações
        const acoes = document.createElement("div");
        acoes.className = "mensagem-acoes";

        
// Botão responder
const btnResponder = document.createElement("button");

btnResponder.type = "button";
btnResponder.textContent = "↶ Responder";
btnResponder.className = "btn-responder";

// Caixa de resposta
const caixaResposta = document.createElement("div");
caixaResposta.className = "caixa-resposta";
caixaResposta.style.display = "none";

const campoResposta = document.createElement("textarea");
campoResposta.placeholder = "Escreve aqui a tua resposta...";
campoResposta.rows = 5;

const botoesResposta = document.createElement("div");
botoesResposta.className = "botoes-resposta";

const btnEnviarResposta = document.createElement("button");
btnEnviarResposta.type = "button";
btnEnviarResposta.textContent = "Enviar resposta";
btnEnviarResposta.className = "btn-enviar-resposta";

const btnCancelarResposta = document.createElement("button");
btnCancelarResposta.type = "button";
btnCancelarResposta.textContent = "Cancelar";
btnCancelarResposta.className = "btn-cancelar-resposta";

// Abrir caixa de resposta
btnResponder.addEventListener("click", () => {
    caixaResposta.style.display = "block";
    campoResposta.focus();
});

// Cancelar resposta
btnCancelarResposta.addEventListener("click", () => {
    caixaResposta.style.display = "none";
    campoResposta.value = "";
});

// Enviar resposta
btnEnviarResposta.addEventListener("click", async () => {

    const resposta = campoResposta.value.trim();

    if (!resposta) {
        alert("Escreve uma resposta antes de enviar.");
        campoResposta.focus();
        return;
    }

    btnEnviarResposta.disabled = true;
    btnEnviarResposta.textContent = "A enviar...";

    try {

        await emailjs.send(
            "service_eignkih",
            "template_qopl6jn",
            {
                to_email: mensagem.email,
                nome: mensagem.nome,
                assunto: mensagem.assunto,
                resposta: resposta,
                email: mensagem.email
            },
            {
                publicKey: "gFyFJ9e3wX9UeTfF3"
            }
        );

        await updateDoc(
            doc(db, "contactMessages", mensagem.id),
            { respondida: true }
        );

        mostrarNotificacao("Resposta enviada com sucesso!");

        caixaResposta.style.display = "none";
        campoResposta.value = "";

    } catch (erro) {

        console.error("Erro ao enviar resposta:", erro);

        alert("Não foi possível enviar a resposta.");

    } finally {

        btnEnviarResposta.disabled = false;
        btnEnviarResposta.textContent = "Enviar resposta";
    }
});

botoesResposta.append(
    btnEnviarResposta,
    btnCancelarResposta
);

caixaResposta.append(
    campoResposta,
    botoesResposta
);

conteudo.appendChild(caixaResposta);

        
        // Botão marcar como lida
const btnLida = document.createElement("button");

btnLida.type = "button";

btnLida.textContent = mensagem.lida
    ? "✓ Marcar como não lida"
    : "○ Marcar como lida";

btnLida.className = "btn-responder";

btnLida.addEventListener("click", async () => {

    btnLida.disabled = true;

    try {

        await updateDoc(
            doc(db, "contactMessages", mensagem.id),
            {
                lida: !mensagem.lida
            }
        );

        mostrarNotificacao(
            mensagem.lida
                ? "Mensagem marcada como não lida!"
                : "Mensagem marcada como lida!"
        );

    } catch (error) {

        console.error("Erro ao atualizar mensagem:", error);

        alert("Não foi possível atualizar o estado da mensagem.");

        btnLida.disabled = false;
    }
});

    // Botão marcar como respondida
const btnRespondida = document.createElement("button");

btnRespondida.type = "button";

btnRespondida.textContent = mensagem.respondida
    ? "✓ Marcar como não respondida"
    : "○ Marcar como respondida";

btnRespondida.className = "btn-responder";

btnRespondida.addEventListener("click", async () => {
    btnRespondida.disabled = true;

    try {
        await updateDoc(
            doc(db, "contactMessages", mensagem.id),
            { respondida: !mensagem.respondida }
        );

        mostrarNotificacao(
            mensagem.respondida
                ? "Mensagem marcada como não respondida!"
                : "Mensagem marcada como respondida!"
        );

    } catch (error) {
        console.error("Erro ao atualizar resposta:", error);
        alert("Não foi possível atualizar o estado da mensagem.");
        btnRespondida.disabled = false;
    }
});

        // Botão eliminar
        const btnEliminar = document.createElement("button");

        btnEliminar.textContent = "▣ Eliminar";
        btnEliminar.className = "btn-eliminar";
        btnEliminar.type = "button";

        btnEliminar.addEventListener("click", async () => {

            const confirmar = confirm(
                "Tens a certeza de que queres eliminar esta mensagem?"
            );

            if (!confirmar) return;

            btnEliminar.disabled = true;
            btnEliminar.textContent = "A eliminar...";

            try {

                await deleteDoc(
                    doc(db, "contactMessages", mensagem.id)
                );

                mostrarNotificacao(
                    "Mensagem eliminada com sucesso!"
                );

            } catch (error) {

                console.error(
                    "Erro ao eliminar mensagem:",
                    error
                );

                alert("Não foi possível eliminar a mensagem.");

                btnEliminar.disabled = false;
                btnEliminar.textContent = "▣ Eliminar";
            }
        });

        // Data e botões
        acoes.append(
        data,
        btnResponder,
        btnLida,
        btnRespondida,
        btnEliminar
);
        

        // Montar cartão
        cartao.append(
            conteudo,
            acoes
        );

        listaMensagens.appendChild(cartao);
    });
}

// ==========================================
// 11. BOTÃO ATUALIZAR
// ==========================================

if (btnAtualizar) {

    btnAtualizar.addEventListener("click", () => {

        atualizarListaMensagens();

        mostrarNotificacao("Lista atualizada!");
    });
}

// ==========================================
// 12. BOTÃO PESQUISAR
// ==========================================

if (btnPesquisar) {

    btnPesquisar.addEventListener("click", () => {
        atualizarListaMensagens();
    });
}

// ==========================================
// 13. PESQUISAR ENQUANTO ESCREVE
// ==========================================

if (pesquisarMensagens) {

    pesquisarMensagens.addEventListener(
        "input",
        atualizarListaMensagens
    );

    pesquisarMensagens.addEventListener("keydown", (evento) => {

        if (evento.key === "Enter") {
            atualizarListaMensagens();
        }
    });
}

// ==========================================
// 14. TERMINAR SESSÃO
// ==========================================

if (btnSair) {

    btnSair.addEventListener("click", async () => {

        try {

            await signOut(auth);

            if (cancelarEscutaMensagens) {
                cancelarEscutaMensagens();
                cancelarEscutaMensagens = null;
            }

            window.location.href = "login.html";

        } catch (error) {

            console.error(
                "Erro ao terminar sessão:",
                error
            );

            alert("Não foi possível terminar a sessão.");
        }
    });
}

// ==========================================
// 15. RECUPERAR TEMA
// ==========================================

const temaGuardado = localStorage.getItem("temaAdmin");

if (temaGuardado === "claro") {
    document.body.classList.add("tema-claro");
}

// ==========================================
// 16. ATUALIZAR BOTÃO DO TEMA
// ==========================================

function atualizarBotaoTema() {

    if (!btnTema) return;

    if (document.body.classList.contains("tema-claro")) {

        btnTema.textContent = "🌙 Tema escuro";

    } else {

        btnTema.textContent = "☀️ Tema claro";
    }
}

atualizarBotaoTema();

// ==========================================
// 17. ALTERNAR TEMA
// ==========================================

if (btnTema) {

    btnTema.addEventListener("click", () => {

        document.body.classList.toggle("tema-claro");

        const temaAtual = document.body.classList.contains("tema-claro")
            ? "claro"
            : "escuro";

        localStorage.setItem("temaAdmin", temaAtual);

        atualizarBotaoTema();
    });
}

// ==========================================
// 18. CONFIGURAÇÕES DE NOTIFICAÇÕES
// ==========================================

// Recuperar preferência guardada
if (notificacoesAtivasInput) {

    notificacoesAtivasInput.checked = notificacoesAtivas;

    notificacoesAtivasInput.addEventListener("change", () => {

        notificacoesAtivas = notificacoesAtivasInput.checked;

        localStorage.setItem(
            "notificacoesAdmin",
            String(notificacoesAtivas)
        );

        if (notificacoesAtivas) {

            mostrarNotificacao("Notificações ativadas!");

        } else {

            mostrarNotificacao("Notificações desativadas!");
        }
    });
}

// ==========================================
// 19. ALTERAR PALAVRA-PASSE
// ==========================================

if (btnAlterarSenha) {

    btnAlterarSenha.addEventListener("click", async () => {

        const user = auth.currentUser;

        // Verificar administrador autenticado
        if (!user || user.uid !== ID_ADMIN) {

            alert("Não foi possível identificar a conta administrativa.");

            return;
        }

        // Verificar email
        if (!user.email) {

            alert("A conta administrativa não possui um email associado.");

            return;
        }

        const confirmar = confirm(
            "Será enviado um link de recuperação para:\n\n" +
            user.email +
            "\n\nQueres continuar?"
        );

        if (!confirmar) return;

        btnAlterarSenha.disabled = true;
        btnAlterarSenha.textContent = "A enviar...";

        try {

            await sendPasswordResetEmail(auth, user.email);

            mostrarNotificacao(
                "Link de recuperação enviado para " + user.email
            );

            alert(
                "Pedido enviado com sucesso!\n\n" +
                "Verifica a tua caixa de entrada e segue as instruções " +
                "para alterar a palavra-passe."
            );

        } catch (error) {

            console.error(
                "Erro ao enviar recuperação da palavra-passe:",
                error
            );

            if (error.code === "auth/too-many-requests") {

                alert(
                    "Foram feitas demasiadas tentativas. " +
                    "Tenta novamente mais tarde."
                );

            } else if (error.code === "auth/network-request-failed") {

                alert(
                    "Falha na ligação à Internet. Verifica a tua conexão."
                );

            } else {

                alert(
                    "Não foi possível enviar o link de recuperação. " +
                    "Tenta novamente."
                );
            }

        } finally {

            btnAlterarSenha.disabled = false;
            btnAlterarSenha.textContent = "Alterar";
        }
    });
}


/* ==========================================
   20. CARREGAR PERFIL DO ADMINISTRADOR
========================================== */

async function carregarPerfil() {

    try {

        const referencia = doc(db, "adminProfile", "admin");
        const resultado = await getDoc(referencia);

        if (resultado.exists()) {

            const dados = resultado.data();
            const nome = dados.nome;

            if (nomeAdminConfig) {
                nomeAdminConfig.textContent = nome;
            }

            if (nomeAdminSidebar) {
                nomeAdminSidebar.textContent = nome;
            }

            if (novoNomeAdmin) {
                novoNomeAdmin.value = nome;
            }
        }

    } catch (error) {

        console.error("Erro ao carregar perfil:", error);
        mostrarNotificacao("Não foi possível carregar o perfil.");
    }
}


/* ==========================================
   21. GUARDAR PERFIL DO ADMINISTRADOR
========================================== */

if (btnGuardarPerfil) {

    btnGuardarPerfil.addEventListener("click", async () => {

        const user = auth.currentUser;

        if (!user || user.uid !== ID_ADMIN) {
            alert("Acesso não autorizado.");
            return;
        }

        const novoNome = novoNomeAdmin.value.trim();

        if (novoNome.length === 0) {
            alert("Introduz o nome do administrador.");
            return;
        }

        if (novoNome.length > 60) {
            alert("O nome não pode ultrapassar 60 caracteres.");
            return;
        }

        btnGuardarPerfil.disabled = true;
        btnGuardarPerfil.textContent = "A guardar...";

        try {

            await setDoc(
                doc(db, "adminProfile", "admin"),
                {
                    nome: novoNome,
                    atualizadoEm: serverTimestamp()
                }
            );

                        await registarAtividade(
                "Perfil atualizado",
                `O nome do administrador foi alterado para ${novoNome}.`
            );

            if (nomeAdminConfig) {
                nomeAdminConfig.textContent = novoNome;
            }

            if (nomeAdminSidebar) {
                nomeAdminSidebar.textContent = novoNome;
            }

            mostrarNotificacao("Perfil atualizado com sucesso!");

        } catch (error) {

            console.error("Erro ao guardar perfil:", error);

            alert("Não foi possível guardar as alterações.");

        } finally {

            btnGuardarPerfil.disabled = false;
            btnGuardarPerfil.textContent = "Guardar alterações";
        }
    });
}


/* ==========================================
   22. PRÉ-VISUALIZAÇÃO DA FOTOGRAFIA
========================================== */

if (novaFotografiaAdmin && fotoAdminConfig) {

    novaFotografiaAdmin.addEventListener("change", () => {

        const ficheiro = novaFotografiaAdmin.files[0];

        if (!ficheiro) return;

        // Validar formato
        const formatosPermitidos = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!formatosPermitidos.includes(ficheiro.type)) {

            alert("Seleciona uma imagem JPG, PNG ou WEBP.");

            novaFotografiaAdmin.value = "";
            return;
        }

        // Limitar tamanho a 2 MB
        if (ficheiro.size > 2 * 1024 * 1024) {

            alert("A fotografia não pode ultrapassar 2 MB.");

            novaFotografiaAdmin.value = "";
            return;
        }

        // Mostrar pré-visualização
        const leitor = new FileReader();

        leitor.onload = (evento) => {

            fotoAdminConfig.src = evento.target.result;

            mostrarNotificacao(
                "Pré-visualização da fotografia atualizada!"
            );
        };

        leitor.onerror = () => {

            alert("Não foi possível carregar esta fotografia.");
        };

        leitor.readAsDataURL(ficheiro);
    });
}

if (btnDescarregarFoto && fotoAdminConfig) {
    btnDescarregarFoto.addEventListener("click", () => {

        if (!novaFotografiaAdmin.files.length) {
            alert("Primeiro seleciona uma fotografia.");
            return;
        }

        const imagem = new Image();

        imagem.onload = () => {
            const canvas = document.createElement("canvas");

            canvas.width = imagem.naturalWidth;
            canvas.height = imagem.naturalHeight;

            const contexto = canvas.getContext("2d");
            contexto.drawImage(imagem, 0, 0);

            const imagemJPEG = canvas.toDataURL("image/jpeg", 0.90);

            const link = document.createElement("a");
            link.href = imagemJPEG;
            link.download = "perfil.jpg";
            link.click();

            registarAtividade(
    "Fotografia descarregada",
    "O administrador descarregou uma fotografia do perfil."
            );

            mostrarNotificacao("Fotografia descarregada!");
        };

        imagem.onerror = () => {
            alert("Não foi possível preparar a fotografia.");
        };

        imagem.src = fotoAdminConfig.src;
    });
}

if (btnAlterarPassword) {
    btnAlterarPassword.addEventListener("click", async () => {

        const utilizador = auth.currentUser;

        if (!utilizador || utilizador.uid !== ID_ADMIN) {
            alert("Acesso não autorizado.");
            return;
        }

        if (!utilizador.email) {
            alert("Não foi encontrado o e-mail da conta.");
            return;
        }

        btnAlterarPassword.disabled = true;
        btnAlterarPassword.textContent = "A enviar...";

        try {
            await sendPasswordResetEmail(auth, utilizador.email);
            console.log("E-mail de redefinição enviado para:", utilizador.email);

           await registarAtividade(
    "Redefinição de palavra-passe",
    "Foi solicitado um e-mail para redefinir a palavra-passe."
); 

            mostrarNotificacao(
                "E-mail de redefinição enviado com sucesso!"
            );

        } catch (error) {
            console.error("Erro ao enviar e-mail:", error);

            alert("Não foi possível enviar o e-mail de redefinição.");
        } finally {
            btnAlterarPassword.disabled = false;
            btnAlterarPassword.textContent = "Alterar palavra-passe";
        }
    });
}

function atualizarEstadoConta() {
    const utilizador = auth.currentUser;

    if (!utilizador) {
        if (estadoConta) {
            estadoConta.textContent = "Sem sessão";
        }

        if (ultimoAcesso) {
            ultimoAcesso.textContent = "Não disponível";
        }

        return;
    }

    if (estadoConta) {
        estadoConta.textContent = "Ativa";
        estadoConta.style.color = "#22c55e";
    }

    if (ultimoAcesso) {
        const data = utilizador.metadata.lastSignInTime;

        ultimoAcesso.textContent = data
            ? new Date(data).toLocaleString("pt-PT")
            : "Não disponível";
    }
}

function atualizarInformacoesConta() {
    const utilizador = auth.currentUser;

    if (!utilizador) return;

    if (emailAdmin) {
        emailAdmin.textContent = utilizador.email || "Não disponível";
    }

    if (verificacaoEmail) {
        if (utilizador.emailVerified) {
            verificacaoEmail.textContent = "Verificado";
            verificacaoEmail.style.color = "#22c55e";
        } else {
            verificacaoEmail.textContent = "Não verificado";
            verificacaoEmail.style.color = "#f59e0b";
        }
    }
}

// REGISTAR ATIVIDADE ADMINISTRATIVA
async function registarAtividade(acao, descricao) {
    try {
        const utilizador = auth.currentUser;

        if (!utilizador || utilizador.uid !== ID_ADMIN) {
            return;
        }

        await addDoc(collection(db, "adminActivity"), {
            acao: acao,
            descricao: descricao,
            data: serverTimestamp()
        });

    } catch (error) {
        console.error("Erro ao registar atividade:", error);
    }
}


// CARREGAR HISTÓRICO DE ATIVIDADES

function carregarHistoricoAtividades() {
    if (!historicoAtividades) return;

    const referencia = query(
        collection(db, "adminActivity"),
        orderBy("data", "desc")
    );

    let atividadesGuardadas = [];

    function mostrarAtividades() {
        historicoAtividades.innerHTML = "";

        const filtro = filtroAtividade
            ? filtroAtividade.value
            : "todas";

        const atividadesFiltradas = atividadesGuardadas.filter(
            (atividade) =>
                filtro === "todas" || atividade.acao === filtro
        );

        if (atividadesFiltradas.length === 0) {
            historicoAtividades.innerHTML =
                "<p>Não existem atividades deste tipo.</p>";
            return;
        }

        atividadesFiltradas.forEach((atividade, indice) => {
            const elemento = document.createElement("div");
            elemento.className = "atividade-item";

            if (indice === 0) {
                elemento.classList.add("atividade-recente");
            }

            let icone = "📌";

            if (atividade.acao === "Sessão iniciada") {
                icone = "🔐";
            } else if (atividade.acao === "Perfil atualizado") {
                icone = "👤";
            } else if (atividade.acao === "Fotografia descarregada") {
                icone = "📷";
            } else if (atividade.acao === "Redefinição de palavra-passe") {
                icone = "🔑";
            }

            const titulo = document.createElement("strong");
            titulo.textContent = `${icone} ${atividade.acao}`;

            const descricao = document.createElement("p");
            descricao.textContent = atividade.descricao;

            const data = document.createElement("small");

            data.textContent = atividade.data
                ? new Intl.DateTimeFormat("pt-PT", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                }).format(atividade.data.toDate())
                : "A processar data...";

            elemento.appendChild(titulo);
            elemento.appendChild(descricao);
            elemento.appendChild(data);

            historicoAtividades.appendChild(elemento);
        });
    }


// EXPORTAR HISTÓRICO PARA CSV
if (btnExportarHistorico) {
    btnExportarHistorico.onclick = () => {

        const filtro = filtroAtividade
            ? filtroAtividade.value
            : "todas";

        const atividadesExportar = atividadesGuardadas.filter(
            atividade =>
                filtro === "todas" || atividade.acao === filtro
        );

        if (atividadesExportar.length === 0) {
            alert("Não existem atividades para exportar.");
            return;
        }

        const cabecalho = ["Atividade", "Descrição", "Data"];

        const linhas = atividadesExportar.map(atividade => {
            const data = atividade.data
                ? new Intl.DateTimeFormat("pt-PT", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                }).format(atividade.data.toDate())
                : "Data não disponível";

            return [
                atividade.acao,
                atividade.descricao,
                data
            ];
        });

        const escapar = valor => {
            let texto = String(valor ?? "");

            if (/^[=+\-@]/.test(texto)) {
                texto = "'" + texto;
            }

            return `"${texto.replace(/"/g, '""')}"`;
        };

        const conteudo = [cabecalho, ...linhas]
            .map(linha => linha.map(escapar).join(";"))
            .join("\r\n");

        const ficheiro = new Blob(
            ["\uFEFF" + conteudo],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(ficheiro);
        const link = document.createElement("a");

        link.href = url;
        link.download = "historico-atividades.csv";

        link.click();

        URL.revokeObjectURL(url);
    };
}


    onSnapshot(referencia, (snapshot) => {
        atividadesGuardadas = snapshot.docs.map(
            (documento) => documento.data()
        );

        mostrarAtividades();

    }, (error) => {
        console.error("Erro ao carregar histórico:", error);

        historicoAtividades.textContent =
            "Não foi possível carregar o histórico.";
    });

    if (filtroAtividade) {
        filtroAtividade.addEventListener("change", mostrarAtividades);
    }
}
