
// AUTOR: VITOR MARUCCI

// Recuperar o ID da demanda pela URL
const parametros = new URLSearchParams(window.location.search);
const idDemanda = Number(parametros.get("id"));
// Armazena os dados da demanda carregada
let demandaAtual = null;


async function carregarDemanda() {

    // Verifica se o identificador é válido
    if (!Number.isInteger(idDemanda) || idDemanda <= 0) {
        return;
    }

    // Consulta a demanda no backend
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
    // Verifica se a resposta foi bem-sucedida
    if (!resposta.ok) {
        console.error("Erro ao consultar demanda:", resposta.status);
        return;
    }

    // Converte a resposta para JSON
    const demandaEncontrada = await resposta.json();
    // Guardar os dados para utilizar na edição
    demandaAtual = demandaEncontrada;

    // Preenche o título
    document.getElementById("tituloDemanda").textContent =
        demandaEncontrada.titulo;

    // Preenche a descrição
    document.getElementById("descricaoDemanda").textContent =
        demandaEncontrada.descricao;

    // Preenche os dados da tabela
    document.getElementById("tipo").textContent =
        demandaEncontrada.tipo;

    document.getElementById("prioridade").textContent =
        demandaEncontrada.prioridade;

    document.getElementById("status").textContent =
        demandaEncontrada.status;

    document.getElementById("projeto").textContent =
        demandaEncontrada.projeto;

    document.getElementById("responsavel").textContent =
        demandaEncontrada.responsavel;

    document.getElementById("criadaEm").textContent =
        demandaEncontrada.dataCriacao;

    document.getElementById("atualizadaEm").textContent =
        demandaEncontrada.ultimaAtualizacao;

    document.getElementById("prazo").textContent =
        demandaEncontrada.prazoFinalizacao ?? "Não definido";

    // Carrega os comentários da demanda
    await carregarComentarios(idDemanda);
}


// Função responsável por buscar e exibir os comentários
async function carregarComentarios(id) {

    // Recuperar os elementos HTML
    const lista = document.getElementById("listaComentarios");
    const mensagemVazia = document.getElementById("mensagemSemComentarios");

    try {

        // Consultar os comentários da demanda
        const token = sessionStorage.getItem("token");

        const resposta = await fetch(
            `http://localhost:3000/demandas/${id}/comentarios`,
            {
                method: "GET",
                headers: {
                "Authorization": `Bearer ${sessionStorage.getItem("token")}`,
                "Content-Type": "application/json"
            },
            }
        );

        // Verificar se a resposta foi bem-sucedida
        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        // Converter a resposta para JSON
        const comentarios = await resposta.json();

        // Remover comentários anteriores, caso existam
        lista.querySelectorAll(".comentario").forEach(function(elemento) {
            elemento.remove();
        });

        // Restaurar a mensagem original de lista vazia
        mensagemVazia.textContent =
            "Ainda não há comentários nesta demanda.";

        // Verificar se existem comentários
        if (comentarios.length === 0) {
            mensagemVazia.style.display = "block";
            return;
        }

        // Ocultar mensagem de lista vazia
        mensagemVazia.style.display = "none";

        // Percorrer os comentários recebidos
        comentarios.forEach(function(comentario) {

            // Criar os elementos HTML
            const div = document.createElement("div");
            const usuario = document.createElement("strong");
            const paragrafo = document.createElement("p");
            const data = document.createElement("small");

            // Definir a classe da div
            div.classList.add("comentario");

            // Preencher os elementos com os dados
            usuario.textContent = comentario.nomeUsuario || "Usuário desconhecido";
            paragrafo.textContent = comentario.texto;
            data.textContent =
                new Date(comentario.dataCriacao).toLocaleString("pt-BR");

            // Montar a estrutura do comentário
            div.appendChild(usuario);
            div.appendChild(paragrafo);
            div.appendChild(data);

            // Adicionar o comentário à lista
            lista.appendChild(div);
        });

    } catch (erro) {

        // Remover comentários anteriores em caso de falha
        lista.querySelectorAll(".comentario").forEach(function(elemento) {
            elemento.remove();
        });

        // Exibir mensagem de erro
        mensagemVazia.textContent =
            "Não foi possível carregar os comentários.";

        mensagemVazia.style.display = "block";

        console.error("Erro ao buscar comentários:", erro);
    }
}


// Recuperar o formulário de comentários
const formularioComentario = document.getElementById("formComentario");


// Recuperar os campos e mensagens do formulário
const campoTexto = document.getElementById("textoComentario");
const mensagemComentario = document.getElementById("mensagemComentario");


// Limpar mensagens antigas quando o usuário começar a digitar
campoTexto.addEventListener("input", function() {
    mensagemComentario.textContent = "";
});


// Executar o envio do formulário
formularioComentario.addEventListener("submit", async function(event) {

    // Impedir o comportamento padrão do formulário
    event.preventDefault();

    // Validar o ID da demanda
    if (!Number.isInteger(idDemanda) || idDemanda <= 0) {
        mensagemComentario.textContent =
            "Identificador da demanda inválido.";

        return;
    }

    // Recuperar o texto digitado
    const texto = campoTexto.value.trim();

    // Validar texto
    if (texto === "") {
        mensagemComentario.textContent =
            "Digite um comentário antes de enviar.";

        return;
    }

    // Recuperar ID do usuário quando o Lucas tiver a boa vontade de armazenar no sessionStorage o id >:(
    const usuarioId = Number(sessionStorage.getItem("usuarioId"));

    // Validar ID do usuário
    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
        mensagemComentario.textContent =
            "Faça login novamente para comentar.";

        return;
    }

    // Montar o objeto do comentário
    const comentario = {
        usuarioId: usuarioId,
        texto: texto
    };

    try {

        // 1. Enviar uma requisição POST para cadastrar o comentário
        const resposta = await fetch(
            `http://localhost:3000/demandas/${idDemanda}/comentarios`,
            {
                // 2. Definir o método HTTP como POST
                method: "POST",

                // 3. Informar que os dados estão no formato JSON
                headers: {
                    "Authorization": `Bearer ${sessionStorage.getItem("token")}`,
                    "Content-Type": "application/json"
                },

                // 4. Converter o objeto comentario em JSON
                body: JSON.stringify(comentario)
            }
        );

        // 5. Converter o corpo da resposta para JSON
        // Caso a resposta não contenha JSON válido, utilizar um objeto vazio
        let dados = {};

        try {
            dados = await resposta.json();
        } catch (erro) {
            console.error("Não foi possível interpretar a resposta:", erro);
        }

        // 6. Verificar se a resposta HTTP indica sucesso
        if (!resposta.ok) {
            mensagemComentario.textContent =
                dados.error || "Erro ao cadastrar comentário.";

            return;
        }

        // 7. Exibir a mensagem de sucesso
        mensagemComentario.textContent =
            dados.mensagem || "Comentário cadastrado com sucesso!";

        // 8. Limpar o campo após o cadastro
        campoTexto.value = "";

        // 9. Recarregar a lista para exibir o novo comentário
        await carregarComentarios(idDemanda);

    } catch (erro) {

        // Tratar falhas de comunicação com o servidor
        mensagemComentario.textContent =
            "Não foi possível conectar ao servidor.";

        console.error("Erro ao cadastrar comentário:", erro);
    }
});

// Recuperar os elementos do formulário de edição
const botaoEditar = document.getElementById("botaoEditar");
const secaoEdicao = document.getElementById("secaoEdicao");


// Abrir o formulário e preencher os campos
botaoEditar.addEventListener("click", function() {

    // Verificar se os dados da demanda foram carregados
    if (!demandaAtual) {
        return;
    }

    // Preencher os campos com os dados atuais
    document.getElementById("edicaoTitulo").value =
        demandaAtual.titulo;

    document.getElementById("edicaoDescricao").value =
        demandaAtual.descricao;

    document.getElementById("edicaoTipo").value =
        demandaAtual.tipo;

    document.getElementById("edicaoPrioridade").value =
        demandaAtual.prioridade;

    document.getElementById("edicaoStatus").value =
        demandaAtual.status;

    document.getElementById("edicaoProjeto").value =
        demandaAtual.projeto;

    document.getElementById("edicaoResponsavel").value =
        demandaAtual.responsavel ?? "";

    document.getElementById("edicaoPrazo").value =
        demandaAtual.prazoFinalizacao ?? "";

    // Exibir o formulário
    secaoEdicao.hidden = false;
});

// Recuperar o formulário de edição
const formularioEdicao = document.getElementById("formEdicao");
const mensagemEdicao = document.getElementById("mensagemEdicao");

// Enviar as alterações da demanda
formularioEdicao.addEventListener("submit", async function(event) {

    // Impedir o recarregamento da página
    event.preventDefault();

    // Montar o objeto com os novos dados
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

        // Enviar os dados para o backend utilizando PUT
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

        // Interpretar a resposta
        const dados = await resposta.json();

        // Verificar se houve algum erro
        if (!resposta.ok) {
            mensagemEdicao.textContent =
                dados.error || "Erro ao atualizar demanda.";
            return;
        }

        // Exibir mensagem de sucesso
        mensagemEdicao.textContent =
            dados.mensagem || "Demanda atualizada com sucesso!";

        // Fechar o formulário
        document.getElementById("secaoEdicao").hidden = true;

        // Atualizar os dados exibidos na página
        await carregarDemanda();

    } catch (erro) {

        mensagemEdicao.textContent =
            "Não foi possível conectar ao servidor.";

        console.error("Erro ao atualizar demanda:", erro);
    }
});

// Recuperar o botão Cancelar
const botaoCancelarEdicao =
    document.getElementById("botaoCancelarEdicao");

// Cancelar a edição
botaoCancelarEdicao.addEventListener("click", function() {

    // Fechar o formulário
    document.getElementById("secaoEdicao").hidden = true;

    // Limpar a mensagem
    mensagemEdicao.textContent = "";
});

// Executar o carregamento inicial da demanda
carregarDemanda();