// AUTOR: VITOR MARUCCI

// Função auxiliar para formatar datas ISO para padrão
function formatarData(dataString, incluirHora = true) {
    if (!dataString) return "Não definido";
    
    const data = new Date(dataString);
    if (isNaN(data.getTime())) return dataString;

    if (incluirHora) {
        return data.toLocaleString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    } else {
        return data.toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        });
    }
}

// Função para carregar apenas os usuários vinculados ao projeto da demanda
async function carregarUsuariosDoProjeto(projetoId, usuarioSelecionadoId = null) {
    const selectResponsavel = document.getElementById("edicaoResponsavel");
    if (!selectResponsavel) return;

    selectResponsavel.innerHTML = '<option value="">Carregando...</option>';

    if (!projetoId) {
        selectResponsavel.innerHTML = '<option value="">Selecione um projeto primeiro</option>';
        return;
    }

    try {
        const token = sessionStorage.getItem("token");
        const resposta = await fetch(`http://localhost:3000/projetos/${projetoId}/membros`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });

        if (!resposta.ok) {
            console.error("Erro ao carregar membros do projeto.");
            selectResponsavel.innerHTML = '<option value="">Erro ao carregar responsáveis</option>';
            return;
        }

        const usuarios = await resposta.json();

        selectResponsavel.innerHTML = '<option value="">Não atribuído</option>';

        if (usuarios.length === 0) {
            selectResponsavel.innerHTML = '<option value="">Nenhum membro neste projeto</option>';
            return;
        }

        usuarios.forEach(u => {
            const option = document.createElement("option");
            option.value = u.id;
            option.textContent = `${u.nome} (${u.perfil})`;

            if (usuarioSelecionadoId && Number(u.id) === Number(usuarioSelecionadoId)) {
                option.selected = true;
            }

            selectResponsavel.appendChild(option);
        });

    } catch (erro) {
        console.error("Erro na requisição de membros:", erro);
        selectResponsavel.innerHTML = '<option value="">Erro de conexão</option>';
    }
}

// Recuperar o ID da demanda pela URL
const parametros = new URLSearchParams(window.location.search);
const idDemanda = Number(parametros.get("id"));
let demandaAtual = null;

async function carregarDemanda() {
    if (!Number.isInteger(idDemanda) || idDemanda <= 0) {
        return;
    }

    const token = sessionStorage.getItem("token");

    const resposta = await fetch(
        `http://localhost:3000/demandas/${idDemanda}`,
        {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        }
    );

    if (!resposta.ok) {
        console.error("Erro ao consultar demanda:", resposta.status);
        return;
    }

    const demandaEncontrada = await resposta.json();
    demandaAtual = demandaEncontrada;

    document.getElementById("tituloDemanda").textContent = demandaEncontrada.titulo;
    document.getElementById("descricaoDemanda").textContent = demandaEncontrada.descricao;
    document.getElementById("tipo").textContent = demandaEncontrada.tipo;
    document.getElementById("prioridade").textContent = demandaEncontrada.prioridade;
    document.getElementById("status").textContent = demandaEncontrada.status;
    document.getElementById("projeto").textContent = demandaEncontrada.projeto;
    document.getElementById("responsavel").textContent = demandaEncontrada.responsavel;

    document.getElementById("criadaEm").textContent = formatarData(demandaEncontrada.dataCriacao, true);
    document.getElementById("atualizadaEm").textContent = formatarData(demandaEncontrada.ultimaAtualizacao, true);
    document.getElementById("prazo").textContent = formatarData(demandaEncontrada.prazoFinalizacao, false);

    await carregarComentarios(idDemanda);
    await carregarHistorico(idDemanda);
}

// Função responsável por buscar e exibir os comentários
async function carregarComentarios(id) {
    const lista = document.getElementById("listaComentarios");
    const mensagemVazia = document.getElementById("mensagemSemComentarios");

    try {
        const token = sessionStorage.getItem("token");
        const resposta = await fetch(
            `http://localhost:3000/demandas/${id}/comentarios`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            }
        );

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const comentarios = await resposta.json();

        lista.querySelectorAll(".comentario").forEach(function(elemento) {
            elemento.remove();
        });

        mensagemVazia.textContent = "Ainda não há comentários nesta demanda.";

        if (comentarios.length === 0) {
            mensagemVazia.style.display = "block";
            return;
        }

        mensagemVazia.style.display = "none";

        comentarios.forEach(function(comentario) {
            const div = document.createElement("div");
            const usuario = document.createElement("strong");
            const paragrafo = document.createElement("p");
            const data = document.createElement("small");

            div.classList.add("comentario");

            usuario.textContent = comentario.nomeUsuario || "Usuário desconhecido";
            paragrafo.textContent = comentario.texto;
            data.textContent = new Date(comentario.dataCriacao).toLocaleString("pt-BR");

            div.appendChild(usuario);
            div.appendChild(paragrafo);
            div.appendChild(data);

            lista.appendChild(div);
        });

    } catch (erro) {
        lista.querySelectorAll(".comentario").forEach(function(elemento) {
            elemento.remove();
        });

        mensagemVazia.textContent = "Não foi possível carregar os comentários.";
        mensagemVazia.style.display = "block";
        console.error("Erro ao buscar comentários:", erro);
    }
}


// Função responsável por buscar e exibir o histórico de alterações
async function carregarHistorico(id) {

    // Recupera os elementos HTML onde o histórico será exibido
    const lista = document.getElementById("listaHistorico");
    const mensagemVazia = document.getElementById("mensagemSemHistorico");
    const mensagemHistorico = document.getElementById("mensagemHistorico");

    try {

        // Recupera o token do usuário logado
        const token = sessionStorage.getItem("token");

        // Solicita ao backend o histórico da demanda selecionada
        const resposta = await fetch(
            `http://localhost:3000/demandas/${id}/historico`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            }
        );

        // Verifica se a consulta foi realizada corretamente
        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        // Converte a resposta para JSON
        const historico = await resposta.json();

        // Remove os registros antigos antes de atualizar a lista
        lista.querySelectorAll(".registroHistorico").forEach(function(elemento) {
            elemento.remove();
        });

        mensagemHistorico.textContent = "";

        // Verifica se existem alterações registradas
        if (historico.length === 0) {
            mensagemVazia.textContent = "Nenhuma alteração registrada nesta demanda.";
            mensagemVazia.style.display = "block";
            return;
        }

        // Esconde a mensagem de histórico vazio
        mensagemVazia.style.display = "none";

        // Percorre cada registro retornado pelo backend
        historico.forEach(function(registro) {

            // Cria os elementos que apresentarão as informações
            const div = document.createElement("div");
            const usuario = document.createElement("strong");
            const campo = document.createElement("p");
            const valores = document.createElement("p");
            const data = document.createElement("small");

            div.classList.add("registroHistorico");

            // Exibe o nome de quem realizou a alteração
            usuario.textContent = registro.nomeUsuario || "Usuário desconhecido";

            // Exibe qual campo da demanda foi alterado
            campo.textContent = `Campo alterado: ${registro.campoAlterado}`;

            // Exibe o valor anterior e o novo valor
            valores.textContent =
                `De: ${registro.valorAnterior ?? "Não definido"} ` +
                `→ Para: ${registro.valorNovo ?? "Não definido"}`;

            // Formata a data e o horário da alteração
            data.textContent = formatarData(registro.dataAlteracao, true);

            // Adiciona as informações ao registro
            div.appendChild(usuario);
            div.appendChild(campo);
            div.appendChild(valores);
            div.appendChild(data);

            // Adiciona o registro à seção de histórico
            lista.appendChild(div);
        });

    } catch (erro) {

        // Exibe uma mensagem caso não seja possível consultar o histórico
        mensagemHistorico.textContent = "Não foi possível carregar o histórico de alterações.";

        console.error("Erro ao buscar histórico:", erro);
    }
}


// Comentários formulário
const formularioComentario = document.getElementById("formComentario");
const campoTexto = document.getElementById("textoComentario");
const mensagemComentario = document.getElementById("mensagemComentario");

campoTexto.addEventListener("input", function() {
    mensagemComentario.textContent = "";
});

formularioComentario.addEventListener("submit", async function(event) {
    event.preventDefault();

    if (!Number.isInteger(idDemanda) || idDemanda <= 0) {
        mensagemComentario.textContent = "Identificador da demanda inválido.";
        return;
    }

    const texto = campoTexto.value.trim();
    if (texto === "") {
        mensagemComentario.textContent = "Digite um comentário antes de enviar.";
        return;
    }

    const usuarioId = Number(sessionStorage.getItem("usuarioId"));
    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
        mensagemComentario.textContent = "Faça login novamente para comentar.";
        return;
    }

    const comentario = { usuarioId, texto };

    try {
        const resposta = await fetch(
            `http://localhost:3000/demandas/${idDemanda}/comentarios`,
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${sessionStorage.getItem("token")}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(comentario)
            }
        );

        let dados = {};
        try { dados = await resposta.json(); } catch (_) {}

        if (!resposta.ok) {
            mensagemComentario.textContent = dados.error || "Erro ao cadastrar comentário.";
            return;
        }

        mensagemComentario.textContent = dados.mensagem || "Comentário cadastrado com sucesso!";
        campoTexto.value = "";
        await carregarComentarios(idDemanda);

        // Carrega também o histórico de alterações da demanda
        await carregarHistorico(idDemanda);

    } catch (erro) {
        mensagemComentario.textContent = "Não foi possível conectar ao servidor.";
        console.error("Erro ao cadastrar comentário:", erro);
    }
});

// Elementos e lógica de Edição
const botaoEditar = document.getElementById("botaoEditar");
const secaoEdicao = document.getElementById("secaoEdicao");
const formularioEdicao = document.getElementById("formEdicao");
const mensagemEdicao = document.getElementById("mensagemEdicao");
const botaoCancelarEdicao = document.getElementById("botaoCancelarEdicao");

// Identificar o perfil do usuário logado
const perfilUsuario = sessionStorage.getItem("usuarioPerfil");
const usuarioLogadoId = Number(sessionStorage.getItem("usuarioId"));

// Normalizar status para comparar com ou sem acentos
function normalizarStatusFront(status) {
    return status
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}



// Abrir o formulário e preencher os campos corretamente
botaoEditar.addEventListener("click", async function() {

    if (!demandaAtual) return;

    mensagemEdicao.textContent = "";

    const ehMembro = perfilUsuario === "Membro da Equipe";

    // Verificar se a demanda pertence ao membro
    if (ehMembro && Number(demandaAtual.responsavelId) !== usuarioLogadoId) {
        mensagemEdicao.textContent =
            "Você não tem permissão para editar esta demanda. Ela não está atribuída a você.";
        secaoEdicao.hidden = false;
        formularioEdicao.hidden = true;
        return;
    }

    formularioEdicao.hidden = false;

    document.getElementById("edicaoTitulo").value = demandaAtual.titulo;
    document.getElementById("edicaoDescricao").value = demandaAtual.descricao;
    document.getElementById("edicaoTipo").value = demandaAtual.tipo;
    document.getElementById("edicaoPrioridade").value = demandaAtual.prioridade;
    document.getElementById("edicaoStatus").value = demandaAtual.status;

    const projetoIdDemanda = demandaAtual.projetoId || demandaAtual.projeto;

    document.getElementById("edicaoProjeto").value = projetoIdDemanda;

    await carregarUsuariosDoProjeto(
        projetoIdDemanda,
        demandaAtual.responsavelId || demandaAtual.responsavel
    );

    document.getElementById("edicaoPrazo").value =
        demandaAtual.prazoFinalizacao
            ? demandaAtual.prazoFinalizacao.split("T")[0]
            : "";

    // Membro só pode alterar o status
    if (ehMembro) {
        document.querySelectorAll(
            "#formEdicao input, #formEdicao textarea, #formEdicao select"
        ).forEach(campo => {
            campo.disabled = campo.id !== "edicaoStatus";
        });
        mensagemEdicao.textContent =
            "Como membro da equipe, você não pode editar os dados da demanda, somente status.";
        const status = document.getElementById("edicaoStatus");
        const atual = demandaAtual.status.normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "").toLowerCase();

        status.innerHTML = "";

        status.add(new Option(demandaAtual.status, demandaAtual.status));

        if (atual === "aberta") {
            status.add(new Option("Em andamento", "Em andamento"));
        } else if (atual === "em andamento") {
            status.add(new Option("Em revisão", "Em revisao"));
        } else {
            status.disabled = true;
        }
    }

    secaoEdicao.hidden = false;
});

// Atualiza a lista de responsáveis se o usuário trocar o projeto no select
document.getElementById("edicaoProjeto").addEventListener("change", async function() {
    const novoProjetoId = this.value;
    await carregarUsuariosDoProjeto(novoProjetoId);
});

// Enviar as alterações da demanda
formularioEdicao.addEventListener("submit", async function(event) {
    event.preventDefault();

    const demandaAtualizada = {
        titulo: document.getElementById("edicaoTitulo").value.trim(),
        descricao: document.getElementById("edicaoDescricao").value.trim(),
        tipo: document.getElementById("edicaoTipo").value,
        prioridade: document.getElementById("edicaoPrioridade").value,
        status: document.getElementById("edicaoStatus").value.trim(),
        projeto: Number(document.getElementById("edicaoProjeto").value),
        responsavel: document.getElementById("edicaoResponsavel").value === ""
            ? ""
            : Number(document.getElementById("edicaoResponsavel").value),
        prazoFinalizacao: document.getElementById("edicaoPrazo").value
    };

    try {
        const resposta = await fetch(
            `http://localhost:3000/demandas/${idDemanda}`,
            {
                method: "PUT",
                headers: {
                    "Authorization": `Bearer ${sessionStorage.getItem("token")}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(demandaAtualizada)
            }
        );

        let dados = {};
        try { dados = await resposta.json(); } catch (_) {}

        if (!resposta.ok) {
            mensagemEdicao.textContent = dados.error || dados.mensagem || "Erro ao atualizar demanda.";
            return;
        }

        mensagemEdicao.textContent = dados.mensagem || "Demanda atualizada com sucesso!";
        secaoEdicao.hidden = true;
        await carregarDemanda();

    } catch (erro) {
        mensagemEdicao.textContent = "Não foi possível conectar ao servidor.";
        console.error("Erro ao atualizar demanda:", erro);
    }
});

// Cancelar a edição
botaoCancelarEdicao.addEventListener("click", function() {
    secaoEdicao.hidden = true;
    mensagemEdicao.textContent = "";
});

// Executar o carregamento inicial da demanda   
carregarDemanda();