// AUTOR: VITOR MARUCCI

// Função auxiliar para formatar datas ISO para padrão
// Basicamente pega aquela data feia que vem do banco e deixa no formato que a gente usa no dia a dia
function formatarData(dataString, incluirHora = true) {
    // Se não tiver data nenhuma, já devolve um aviso padrão pra não quebrar
    if (!dataString) return "Não definido";
    
    const data = new Date(dataString);
    // Se a data vier fora de padrao e o JS não conseguir ler, devolve do jeito que veio mesmo
    if (isNaN(data.getTime())) return dataString;

    // Aqui vê se é pra mostrar data + hora ou só o dia/mês/ano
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
// Serve pra popular o select de responsável só com quem realmente tá naquele projeto
async function carregarUsuariosDoProjeto(projetoId, usuarioSelecionadoId = null) {
    const selectResponsavel = document.getElementById("edicaoResponsavel");
    // Se esse select nem tiver na página, já para por aqui
    if (!selectResponsavel) return;

    // Coloca um texto temporário pro usuário saber que tá carregando
    selectResponsavel.innerHTML = '<option value="">Carregando...</option>';

    // Se nenhum projeto foi escolhido ainda, nem faz sentido ir no backend
    if (!projetoId) {
        selectResponsavel.innerHTML = '<option value="">Selecione um projeto primeiro</option>';
        return;
    }

    try {
        // Pega o token salvo na sessão pra autenticar a chamada
        const token = sessionStorage.getItem("token");
        const resposta = await fetch(`http://localhost:3000/projetos/${projetoId}/membros`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });

        // Se a API responder com erro, avisa direto no select e encerra
        if (!resposta.ok) {
            console.error("Erro ao carregar membros do projeto.");
            selectResponsavel.innerHTML = '<option value="">Erro ao carregar responsáveis</option>';
            return;
        }

        const usuarios = await resposta.json();

        // Deixa sempre a opção de não ter ninguém atribuído
        selectResponsavel.innerHTML = '<option value="">Não atribuído</option>';

        // Se o projeto ainda não tiver membros cadastrados
        if (usuarios.length === 0) {
            selectResponsavel.innerHTML = '<option value="">Nenhum membro neste projeto</option>';
            return;
        }

        // Vai montando cada <option> com o nome e o perfil da pessoa
        usuarios.forEach(u => {
            const option = document.createElement("option");
            option.value = u.id;
            option.textContent = `${u.nome} (${u.perfil})`;

            // Se esse cara já era o responsável pela demanda, já deixa ele marcado no select
            if (usuarioSelecionadoId && Number(u.id) === Number(usuarioSelecionadoId)) {
                option.selected = true;
            }

            selectResponsavel.appendChild(option);
        });

    } catch (erro) {
        // Cai aqui se o servidor tiver fora do ar ou der erro de rede
        console.error("Erro na requisição de membros:", erro);
        selectResponsavel.innerHTML = '<option value="">Erro de conexão</option>';
    }
}

// Recuperar o ID da demanda pela URL
// Pega o "?id=..." lá de cima da barra do navegador e transforma em número
const parametros = new URLSearchParams(window.location.search);
const idDemanda = Number(parametros.get("id"));
// Guarda os dados da demanda carregada pra gente reaproveitar quando abrir a edição
let demandaAtual = null;

// Função principal que busca tudo da demanda e joga na tela
async function carregarDemanda() {
    // Se vier um ID inválido na URL (tipo letra, zero ou negativo), nem tenta buscar
    if (!Number.isInteger(idDemanda) || idDemanda <= 0) {
        return;
    }

    const token = sessionStorage.getItem("token");

    // Bate no backend pra pegar os dados dessa demanda específica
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
    // Salva numa variável global pra usar depois na parte de edição
    demandaAtual = demandaEncontrada;

    // Vai preenchendo cada campo da tela com o que voltou da API
    document.getElementById("tituloDemanda").textContent = demandaEncontrada.titulo;
    document.getElementById("descricaoDemanda").textContent = demandaEncontrada.descricao;
    document.getElementById("tipo").textContent = demandaEncontrada.tipo;
    document.getElementById("prioridade").textContent = demandaEncontrada.prioridade;
    document.getElementById("status").textContent = demandaEncontrada.status;
    document.getElementById("projeto").textContent = demandaEncontrada.projeto;
    document.getElementById("responsavel").textContent = demandaEncontrada.responsavel;

    // Formata as datas antes de exibir
    document.getElementById("criadaEm").textContent = formatarData(demandaEncontrada.dataCriacao, true);
    document.getElementById("atualizadaEm").textContent = formatarData(demandaEncontrada.ultimaAtualizacao, true);
    document.getElementById("prazo").textContent = formatarData(demandaEncontrada.prazoFinalizacao, false);

    // Depois de carregar a demanda, já puxa também os comentários e o histórico dela
    await carregarComentarios(idDemanda);
    await carregarHistorico(idDemanda);
}

// Função responsável por buscar e exibir os comentários
async function carregarComentarios(id) {
    const lista = document.getElementById("listaComentarios");
    const mensagemVazia = document.getElementById("mensagemSemComentarios");

    try {
        const token = sessionStorage.getItem("token");
        // Pede pro backend a lista de comentários dessa demanda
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

        // Limpa os comentários antigos da tela antes de desenhar de novo (pra não duplicar)
        lista.querySelectorAll(".comentario").forEach(function(elemento) {
            elemento.remove();
        });

        mensagemVazia.textContent = "Ainda não há comentários nesta demanda.";

        // Se ninguém comentou nada ainda, mostra a mensagem de vazio e sai
        if (comentarios.length === 0) {
            mensagemVazia.style.display = "block";
            return;
        }

        // Esconde o aviso de vazio porque tem comentário pra mostrar
        mensagemVazia.style.display = "none";

        // Vai criando o bloquinho HTML de cada comentário
        comentarios.forEach(function(comentario) {
            const div = document.createElement("div");
            const usuario = document.createElement("strong");
            const paragrafo = document.createElement("p");
            const data = document.createElement("small");

            div.classList.add("comentario");

            // Coloca quem comentou, o texto e a data formatada
            usuario.textContent = comentario.nomeUsuario || "Usuário desconhecido";
            paragrafo.textContent = comentario.texto;
            data.textContent = new Date(comentario.dataCriacao).toLocaleString("pt-BR");

            div.appendChild(usuario);
            div.appendChild(paragrafo);
            div.appendChild(data);

            lista.appendChild(div);
        });

    } catch (erro) {
        // Se deu algum erro na hora de buscar, limpa a lista e avisa na tela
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
// Pega os elementos do form onde o usuário escreve e envia um comentário novo
const formularioComentario = document.getElementById("formComentario");
const campoTexto = document.getElementById("textoComentario");
const mensagemComentario = document.getElementById("mensagemComentario");

// Quando a pessoa começa a digitar de novo, limpa qualquer aviso que tava na tela
campoTexto.addEventListener("input", function() {
    mensagemComentario.textContent = "";
});

// Dispara quando clica em enviar no formulário de comentário
formularioComentario.addEventListener("submit", async function(event) {
    // Impede a página de recarregar
    event.preventDefault();

    // Confere se o ID da demanda tá válido antes de mandar
    if (!Number.isInteger(idDemanda) || idDemanda <= 0) {
        mensagemComentario.textContent = "Identificador da demanda inválido.";
        return;
    }

    // Tira espaços em branco nas pontas e vê se a pessoa escreveu alguma coisa mesmo
    const texto = campoTexto.value.trim();
    if (texto === "") {
        mensagemComentario.textContent = "Digite um comentário antes de enviar.";
        return;
    }

    // Checa se tem um usuário logado certinho na sessão
    const usuarioId = Number(sessionStorage.getItem("usuarioId"));
    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
        mensagemComentario.textContent = "Faça login novamente para comentar.";
        return;
    }

    const comentario = { usuarioId, texto };

    try {
        // Manda o POST pro backend gravar o comentário no banco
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

        // Tenta ler o JSON de resposta sem dar erro se vier vazio
        let dados = {};
        try { dados = await resposta.json(); } catch (_) {}

        // Se o backend recusar, mostra a mensagem de erro
        if (!resposta.ok) {
            mensagemComentario.textContent = dados.error || "Erro ao cadastrar comentário.";
            return;
        }

        // Mostra que deu certo e limpa o campo e recarrega a lista de comentários
        mensagemComentario.textContent = dados.mensagem || "Comentário cadastrado com sucesso!";
        campoTexto.value = "";
        await carregarComentarios(idDemanda);

        // Carrega também o histórico de alterações da demanda
        await carregarHistorico(idDemanda);

    } catch (erro) {
        // Caso o servidor esteja offline ou caia a internet
        mensagemComentario.textContent = "Não foi possível conectar ao servidor.";
        console.error("Erro ao cadastrar comentário:", erro);
    }
});

const botaoEditar = document.getElementById("botaoEditar");
const secaoEdicao = document.getElementById("secaoEdicao");
const formularioEdicao = document.getElementById("formEdicao");
const mensagemEdicao = document.getElementById("mensagemEdicao");
const botaoCancelarEdicao = document.getElementById("botaoCancelarEdicao");

// Identificar o perfil do usuário logado
const perfilUsuario = sessionStorage.getItem("usuarioPerfil");
const usuarioLogadoId = Number(sessionStorage.getItem("usuarioId"));

// Normalizar status para comparar com ou sem acentos
// Tira acento e joga tudo pra minúsculo pra não dar problema na hora de comparar texto
function normalizarStatusFront(status) {
    return status
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}



// Abrir o formulário e preencher os campos corretamente
botaoEditar.addEventListener("click", async function() {

    // Se a demanda ainda não terminou de carregar, não faz nada
    if (!demandaAtual) return;

    mensagemEdicao.textContent = "";

    const ehMembro = perfilUsuario === "Membro da Equipe";

    // Verificar se a demanda pertence ao membro
    // Se for membro da equipe, só deixa editar se a demanda estiver vinculada a ele
    if (ehMembro && Number(demandaAtual.responsavelId) !== usuarioLogadoId) {
        mensagemEdicao.textContent =
            "Você não tem permissão para editar esta demanda. Ela não está atribuída a você.";
        secaoEdicao.hidden = false;
        formularioEdicao.hidden = true;
        return;
    }

    formularioEdicao.hidden = false;

    // Preenche os inputs do form com os valores atuais da demanda
    document.getElementById("edicaoTitulo").value = demandaAtual.titulo;
    document.getElementById("edicaoDescricao").value = demandaAtual.descricao;
    document.getElementById("edicaoTipo").value = demandaAtual.tipo;
    document.getElementById("edicaoPrioridade").value = demandaAtual.prioridade;
    document.getElementById("edicaoStatus").value = demandaAtual.status;

    const projetoIdDemanda = demandaAtual.projetoId || demandaAtual.projeto;

    document.getElementById("edicaoProjeto").value = projetoIdDemanda;

    // Carrega os membros desse projeto e já marca quem é o responsável atual
    await carregarUsuariosDoProjeto(
        projetoIdDemanda,
        demandaAtual.responsavelId || demandaAtual.responsavel
    );

    // Pega só a parte da data (YYYY-MM-DD) pra caber no input type="date"
    document.getElementById("edicaoPrazo").value =
        demandaAtual.prazoFinalizacao
            ? demandaAtual.prazoFinalizacao.split("T")[0]
            : "";

    // Membro só pode alterar o status
    if (ehMembro) {
        // Trava todos os outros campos e deixa só o select de status habilitado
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

        // Limpa o select de status pra montar só as opções que o membro pode escolher
        status.innerHTML = "";

        // Deixa o status atual selecionado por padrão
        status.add(new Option(demandaAtual.status, demandaAtual.status));

        // Libera só o próximo passo do fluxo (Aberta -> Em andamento -> Em revisão)
        if (atual === "aberta") {
            status.add(new Option("Em andamento", "Em andamento"));
        } else if (atual === "em andamento") {
            status.add(new Option("Em revisão", "Em revisao"));
        } else {
            // Se já passou disso, trava o select também
            status.disabled = true;
        }
    }

    // Mostra o formulário de edição na tela
    secaoEdicao.hidden = false;
});

// Atualiza a lista de responsáveis se o usuário trocar o projeto no select
document.getElementById("edicaoProjeto").addEventListener("change", async function() {
    const novoProjetoId = this.value;
    await carregarUsuariosDoProjeto(novoProjetoId);
});

// Enviar as alterações da demanda
formularioEdicao.addEventListener("submit", async function(event) {
    // Evita o reload padrão do formulário
    event.preventDefault();

    // Monta o objeto com os dados atualizados pra mandar pro backend
    const demandaAtualizada = {
        titulo: document.getElementById("edicaoTitulo").value.trim(),
        descricao: document.getElementById("edicaoDescricao").value.trim(),
        tipo: document.getElementById("edicaoTipo").value,
        prioridade: document.getElementById("edicaoPrioridade").value,
        status: document.getElementById("edicaoStatus").value.trim(),
        projeto: Number(document.getElementById("edicaoProjeto").value),
        // Se escolheu "Não atribuído", manda vazio; senão transforma o ID em número
        responsavel: document.getElementById("edicaoResponsavel").value === ""
            ? ""
            : Number(document.getElementById("edicaoResponsavel").value),
        prazoFinalizacao: document.getElementById("edicaoPrazo").value
    };

    try {
        // Manda o PUT pra atualizar a demanda no banco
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

        // Se deu erro na atualização, exibe o motivo
        if (!resposta.ok) {
            mensagemEdicao.textContent = dados.error || dados.mensagem || "Erro ao atualizar demanda.";
            return;
        }

        // Fecha a edição e recarrega a demanda pra já atualizar os dados e o histórico na tela
        mensagemEdicao.textContent = dados.mensagem || "Demanda atualizada com sucesso!";
        secaoEdicao.hidden = true;
        await carregarDemanda();

    } catch (erro) {
        mensagemEdicao.textContent = "Não foi possível conectar ao servidor.";
        console.error("Erro ao atualizar demanda:", erro);
    }
});

// Cancelar a edição
// Só esconde a área de edição e limpa qualquer mensagem de aviso
botaoCancelarEdicao.addEventListener("click", function() {
    secaoEdicao.hidden = true;
    mensagemEdicao.textContent = "";
});

// Executar o carregamento inicial da demanda   
// Assim que a página abre, já chama essa função pra montar tudo
carregarDemanda();