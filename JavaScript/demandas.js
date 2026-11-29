// Autor original: Eduardo Monteiro de Castro da Fonseca
// Integração com o backend

// Armazena todas as demandas recebidas do backend.
let demandas = [];

// Recupera os elementos da página utilizados na listagem.
const corpoTabela = document.getElementById("corpoTabela");
const mensagemVazia = document.getElementById("mensagemVazia");
const campoBusca = document.getElementById("campoBusca");
const botaoLimpar = document.getElementById("botaoLimpar");
const campoOrdenar = document.getElementById("campoOrdenar");

// Converte datas do backend (AAAA-MM-DD) para DD/MM/AAAA
// Ajusta o formato da data para facilitar a leitura na tabela.
function formatarData(data) {
    // Retorna uma mensagem padrão caso não exista uma data.
    if (!data) {
        return "Não definido";
    }

    // Separa ano, mês e dia da data recebida.
    const partes = data.substring(0, 10).split("-");

    // Mantém o valor original caso a data não tenha três partes.
    if (partes.length !== 3) {
        return data;
    }

    // Monta a data no formato brasileiro.
    return partes[2] + "/" + partes[1] + "/" + partes[0];
}

// Busca as demandas cadastradas no backend
// Consulta a API e armazena os dados para exibição na listagem.
async function carregarDemandas() {
    try {
        // Recupera o token de autenticação armazenado na sessão.
        const token = sessionStorage.getItem("token");

        // Faz uma requisição GET para buscar as demandas cadastradas.
        const resposta = await fetch("http://localhost:3000/demandas", {
            method: "GET",
            headers: {
                // Envia o token para autenticar a requisição.
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });

        // Verifica se a API retornou uma resposta válida.
        if (!resposta.ok) {
            throw new Error("Erro ao consultar demandas: " + resposta.status);
        }

        // Converte os dados recebidos para JSON.
        const dados = await resposta.json();

        // Adapta os nomes dos campos retornados pelo backend
        // Organiza os dados em um formato padronizado para utilização no frontend.
        demandas = dados.map(function (d) {
            return {
                id: d.id,
                titulo: d.titulo,
                descricao: d.descricao,
                tipo: d.tipo,
                prioridade: d.prioridade,
                status: d.status,
                // Define valores padrão caso projeto ou responsável não estejam disponíveis.
                projeto: d.projeto || "Não definido",
                responsavel: d.responsavel || "Sem responsável",
                // Formata as datas antes de armazená-las.
                criadaEm: formatarData(d.dataCriacao),
                prazo: formatarData(d.prazoFinalizacao)
            };
        });

        // Disponibiliza a lista também pelo objeto global window.
        window.demandas = demandas;

        // Atualiza a tabela utilizando os dados carregados.
        buscar();

    } catch (erro) {
        // Exibe detalhes do erro no console para facilitar a identificação do problema.
        console.error("Erro ao carregar demandas:", erro);

        // Informa na página que não foi possível carregar os dados.
        mensagemVazia.textContent = "Não foi possível carregar as demandas.";
        mensagemVazia.style.display = "block";
    }
}

// Monta a tabela a partir das demandas
// Recebe uma lista de demandas e cria as linhas correspondentes na tabela.
function mostrarDemandas(lista) {
    // Verifica se existem demandas para exibir.
    if (lista.length === 0) {
        // Limpa o conteúdo anterior da tabela.
        corpoTabela.innerHTML = "";

        // Exibe uma mensagem informando que nenhum resultado foi encontrado.
        mensagemVazia.textContent = "Nenhuma demanda encontrada.";
        mensagemVazia.style.display = "block";
        return;
    }

    // Esconde a mensagem quando existem demandas para exibir.
    mensagemVazia.style.display = "none";

    // Armazena o HTML das linhas antes de inserir tudo na tabela.
    let textoDaTabela = "";

    // Percorre todas as demandas recebidas.
    for (let i = 0; i < lista.length; i++) {
        const demanda = lista[i];

        // Cria uma linha e preenche suas células com os dados da demanda.
        textoDaTabela += "<tr>";
        textoDaTabela += "<td>" + demanda.titulo + "</td>";
        textoDaTabela += "<td>" + demanda.tipo + "</td>";
        textoDaTabela += "<td>" + demanda.prioridade + "</td>";
        textoDaTabela += "<td>" + demanda.status + "</td>";
        textoDaTabela += "<td>" + demanda.projeto + "</td>";
        textoDaTabela += "<td>" + demanda.responsavel + "</td>";
        textoDaTabela += "<td>" + demanda.criadaEm + "</td>";
        textoDaTabela += "<td>" + demanda.prazo + "</td>";

        // Cria um link que abre a página de detalhes da demanda utilizando seu ID.
        textoDaTabela += "<td><a href='detalhes_demanda.html?id=" + demanda.id + "'>Ver detalhes</a></td>";
        textoDaTabela += "</tr>";
    }

    // Insere todas as linhas montadas no corpo da tabela.
    corpoTabela.innerHTML = textoDaTabela;
}

// Converte DD/MM/AAAA para um objeto Date
// Permite comparar datas corretamente durante a ordenação.
function converterData(data) {
    // Envia datas não definidas para uma data distante no futuro.
    if (!data || data === "Não definido") {
        return new Date(9999, 0, 1);
    }

    // Separa dia, mês e ano.
    const partes = data.split("/");

    // Cria um objeto Date utilizando os valores separados.
    return new Date(
        Number(partes[2]),
        Number(partes[1]) - 1,
        Number(partes[0])
    );
}

// Normaliza textos para comparar prioridades com ou sem acento
// Remove acentos e converte o texto para letras minúsculas.
function normalizarTexto(texto) {
    return texto.normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

// Peso de cada prioridade
// Define valores numéricos para estabelecer a ordem das prioridades.
const pesoPrioridade = {
    "critica": 4,
    "alta": 3,
    "media": 2,
    "baixa": 1
};

// Ordena a lista pelo critério escolhido
// Recebe uma lista e o critério selecionado pelo usuário.
function ordenarLista(lista, criterio) {
    // Cria uma cópia para ordenar sem modificar a lista original.
    const listaOrdenada = lista.slice();

    // Ordena da maior para a menor prioridade.
    if (criterio === "prioridade") {
        listaOrdenada.sort(function (a, b) {
            return pesoPrioridade[normalizarTexto(b.prioridade)] -
                pesoPrioridade[normalizarTexto(a.prioridade)];
        });
    }

    // Ordena pela data de criação, da mais antiga para a mais recente.
    if (criterio === "criacao") {
        listaOrdenada.sort(function (a, b) {
            return converterData(a.criadaEm) - converterData(b.criadaEm);
        });
    }

    // Ordena pelo prazo de finalização, do mais próximo para o mais distante.
    if (criterio === "prazo") {
        listaOrdenada.sort(function (a, b) {
            return converterData(a.prazo) - converterData(b.prazo);
        });
    }

    // Ordena os status em ordem alfabética.
    if (criterio === "status") {
        listaOrdenada.sort(function (a, b) {
            return a.status.localeCompare(b.status);
        });
    }

    // Retorna a lista após aplicar o critério escolhido.
    return listaOrdenada;
}

// Busca pelo título e ordena o resultado
// Filtra as demandas pelo texto digitado e aplica a ordenação selecionada.
function buscar() {
    // Recupera o texto da pesquisa e converte para minúsculas.
    const texto = campoBusca.value.toLowerCase();

    // Lista que armazenará apenas as demandas encontradas.
    const demandasEncontradas = [];

    // Percorre todas as demandas cadastradas.
    for (let i = 0; i < demandas.length; i++) {
        const demanda = demandas[i];

        // Obtém o título da demanda para realizar a comparação.
        const titulo = demanda.titulo.toLowerCase();

        // Verifica se o título contém o texto pesquisado.
        if (titulo.includes(texto)) {
            demandasEncontradas.push(demanda);
        }
    }

    // Ordena os resultados de acordo com o critério selecionado na página.
    const demandasOrdenadas = ordenarLista(
        demandasEncontradas,
        campoOrdenar.value
    );

    // Atualiza a tabela com os resultados encontrados e ordenados.
    mostrarDemandas(demandasOrdenadas);
}

// Executa uma nova pesquisa sempre que o usuário digitar no campo de busca.
campoBusca.addEventListener("input", buscar);

// Atualiza a listagem quando o critério de ordenação for alterado.
campoOrdenar.addEventListener("change", buscar);

// Limpa os filtros e restaura a exibição de todas as demandas.
botaoLimpar.addEventListener("click", function () {
    campoBusca.value = "";
    campoOrdenar.value = "";

    // Mostra novamente a lista completa, sem aplicar filtros.
    mostrarDemandas(demandas);
});

// Inicializa a listagem
// Busca os dados no backend assim que o script é executado.
carregarDemandas();