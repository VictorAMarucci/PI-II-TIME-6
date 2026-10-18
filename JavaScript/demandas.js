//Autor:Eduardo Monteiro de Castro da Fonseca
// dados fixos por enquanto, backend ainda nao foi feito
window.demandas = [
    {
        id: 1,
        titulo: "Corrigir tela de login",
        descricao: "A tela de login atual está com um bug onde ela faz uma cadastracao dupla no banco de dados",
        tipo: "Defeito",
        prioridade: "Alta",
        status: "Em andamento",
        projeto: "Projeto 1",
        responsavel: "Joao",
        criadaEm: "12/09/2026",
        atualizadaEm: "14/09/2026",
        prazo: "15/09/2026"
    },

    {
        id: 2,
        titulo: "Erro ao filtrar demandas",
        descricao: "O sistema apresenta um erro ao realizar filtros na listagem de demandas.",
        tipo: "Defeito",
        prioridade: "Critica",
        status: "Aberta",
        projeto: "Projeto 1",
        responsavel: "Carlos",
        criadaEm: "10/09/2026",
        atualizadaEm: "10/09/2026",
        prazo: "20/09/2026"
    },

    {
        id: 3,
        titulo: "Ajustar layout do dashboard",
        descricao: "Melhorar a organização visual dos elementos apresentados no dashboard.",
        tipo: "Melhoria",
        prioridade: "Media",
        status: "Em andamento",
        projeto: "Projeto 1",
        responsavel: "Ana",
        criadaEm: "05/09/2026",
        atualizadaEm: "08/09/2026",
        prazo: "25/09/2026"
    },

    {
        id: 4,
        titulo: "Documentar API",
        descricao: "Criar a documentação dos endpoints utilizados pela API do sistema.",
        tipo: "Documentacao",
        prioridade: "Media",
        status: "Aberta",
        projeto: "Projeto 1",
        responsavel: "Cesar",
        criadaEm: "28/08/2026",
        atualizadaEm: "30/08/2026",
        prazo: "30/09/2026"
    }
];

const corpoTabela = document.getElementById("corpoTabela");
const mensagemVazia = document.getElementById("mensagemVazia");
const campoBusca = document.getElementById("campoBusca");
const botaoLimpar = document.getElementById("botaoLimpar");
const campoOrdenar = document.getElementById("campoOrdenar");

// monta a tabela a partir das demandas
function mostrarDemandas(lista) {

    if (lista.length === 0) {
        corpoTabela.innerHTML = "";
        mensagemVazia.style.display = "block";
        return;
    }

    mensagemVazia.style.display = "none";

    let textoDaTabela = "";

    for (let i = 0; i < lista.length; i++) {

        const demanda = lista[i];

        textoDaTabela += "<tr>";
        textoDaTabela += "<td>" + demanda.titulo + "</td>";
        textoDaTabela += "<td>" + demanda.tipo + "</td>";
        textoDaTabela += "<td>" + demanda.prioridade + "</td>";
        textoDaTabela += "<td>" + demanda.status + "</td>";
        textoDaTabela += "<td>" + demanda.projeto + "</td>";
        textoDaTabela += "<td>" + demanda.responsavel + "</td>";
        textoDaTabela += "<td>" + demanda.criadaEm + "</td>";
        textoDaTabela += "<td>" + demanda.prazo + "</td>";
        textoDaTabela += "<td><a href='detalhes_demanda.html?id=" + demanda.id + "'>Ver detalhes</a></td>";
        textoDaTabela += "</tr>";
    }

    corpoTabela.innerHTML = textoDaTabela;
}

// converte uma data no formato dd/mm/aaaa pra um valor que da pra comparar
function converterData(data) {
    const partes = data.split("/");
    const dia = partes[0];
    const mes = partes[1];
    const ano = partes[2];
    return new Date(ano + "-" + mes + "-" + dia);
}

// peso de cada prioridade que é usado na hora de ordenar
const pesoPrioridade = {
    "Critica": 4,
    "Alta": 3,
    "Media": 2,
    "Baixa": 1
};

// recebe uma lista de demandas e devolve ela ordenada pelo criterio escolhido
function ordenarLista(lista, criterio) {

    const listaOrdenada = lista.slice(); // copia a lista sem alterar a original

    if (criterio === "prioridade") {
        listaOrdenada.sort(function (a, b) {
            return pesoPrioridade[b.prioridade] - pesoPrioridade[a.prioridade];
        });
    }

    if (criterio === "criacao") {
        listaOrdenada.sort(function (a, b) {
            return converterData(a.criadaEm) - converterData(b.criadaEm);
        });
    }

    if (criterio === "prazo") {
        listaOrdenada.sort(function (a, b) {
            return converterData(a.prazo) - converterData(b.prazo);
        });
    }

    if (criterio === "status") {
        listaOrdenada.sort(function (a, b) {
            return a.status.localeCompare(b.status);
        });
    }

    return listaOrdenada;
}

// filtra pelo titulo conforme o usuario digita e ja ordena o resultado
function buscar() {

    const texto = campoBusca.value.toLowerCase();

    const demandasEncontradas = [];

    for (let i = 0; i < demandas.length; i++) {

        const demanda = demandas[i];
        const titulo = demanda.titulo.toLowerCase();

        if (titulo.includes(texto)) {
            demandasEncontradas.push(demanda);
        }
    }

    const demandasOrdenadas = ordenarLista(demandasEncontradas, campoOrdenar.value);

    mostrarDemandas(demandasOrdenadas);
}

campoBusca.addEventListener("input", buscar);

campoOrdenar.addEventListener("change", buscar);

botaoLimpar.addEventListener("click", function () {
    campoBusca.value = "";
    campoOrdenar.value = "";
    mostrarDemandas(demandas);
});

mostrarDemandas(demandas);