
// Autor original: Eduardo Monteiro de Castro da Fonseca
// Integração com o backend

let demandas = [];

const corpoTabela = document.getElementById("corpoTabela");
const mensagemVazia = document.getElementById("mensagemVazia");
const campoBusca = document.getElementById("campoBusca");
const botaoLimpar = document.getElementById("botaoLimpar");
const campoOrdenar = document.getElementById("campoOrdenar");

// Converte datas do backend (AAAA-MM-DD) para DD/MM/AAAA
function formatarData(data) {
    if (!data) {
        return "Não definido";
    }

    const partes = data.substring(0, 10).split("-");

    if (partes.length !== 3) {
        return data;
    }

    return partes[2] + "/" + partes[1] + "/" + partes[0];
}

// Busca as demandas cadastradas no backend
async function carregarDemandas() {
    try {
        const token = sessionStorage.getItem("token");

        const resposta = await fetch("http://localhost:3000/demandas", {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            }
        });

        if (!resposta.ok) {
            throw new Error("Erro ao consultar demandas: " + resposta.status);
        }

        const dados = await resposta.json();

        // Adapta os nomes dos campos retornados pelo backend
        demandas = dados.map(function (d) {
            return {
                id: d.id,
                titulo: d.titulo,
                descricao: d.descricao,
                tipo: d.tipo,
                prioridade: d.prioridade,
                status: d.status,
                projeto: d.projeto || "Não definido",
                responsavel: d.responsavel || "Sem responsável",
                criadaEm: formatarData(d.dataCriacao),
                prazo: formatarData(d.prazoFinalizacao)
            };
        });

        window.demandas = demandas;

        buscar();

    } catch (erro) {
        console.error("Erro ao carregar demandas:", erro);
        mensagemVazia.textContent = "Não foi possível carregar as demandas.";
        mensagemVazia.style.display = "block";
    }
}

// Monta a tabela a partir das demandas
function mostrarDemandas(lista) {
    if (lista.length === 0) {
        corpoTabela.innerHTML = "";
        mensagemVazia.textContent = "Nenhuma demanda encontrada.";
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

// Converte DD/MM/AAAA para um objeto Date
function converterData(data) {
    if (!data || data === "Não definido") {
        return new Date(9999, 0, 1);
    }

    const partes = data.split("/");

    return new Date(
        Number(partes[2]),
        Number(partes[1]) - 1,
        Number(partes[0])
    );
}

// Normaliza textos para comparar prioridades com ou sem acento
function normalizarTexto(texto) {
    return texto.normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

// Peso de cada prioridade
const pesoPrioridade = {
    "critica": 4,
    "alta": 3,
    "media": 2,
    "baixa": 1
};

// Ordena a lista pelo critério escolhido
function ordenarLista(lista, criterio) {
    const listaOrdenada = lista.slice();

    if (criterio === "prioridade") {
        listaOrdenada.sort(function (a, b) {
            return pesoPrioridade[normalizarTexto(b.prioridade)] -
                pesoPrioridade[normalizarTexto(a.prioridade)];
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

// Busca pelo título e ordena o resultado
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

    const demandasOrdenadas = ordenarLista(
        demandasEncontradas,
        campoOrdenar.value
    );

    mostrarDemandas(demandasOrdenadas);
}

campoBusca.addEventListener("input", buscar);
campoOrdenar.addEventListener("change", buscar);

botaoLimpar.addEventListener("click", function () {
    campoBusca.value = "";
    campoOrdenar.value = "";
    mostrarDemandas(demandas);
});

// Inicializa a listagem
carregarDemandas();
