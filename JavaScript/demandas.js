// dados fixos por enquanto, backend ainda nao foi feito
const demandas = [
    { titulo: "Corrigir tela de login", tipo: "Defeito", prioridade: "Alta", status: "Em andamento", projeto: "Projeto 1", responsavel: "Joao", criadaEm: "12/09/2026", prazo: "15/09/2026" },
    { titulo: "Erro ao filtrar demandas", tipo: "Defeito", prioridade: "Critica", status: "Aberta", projeto: "Projeto 1", responsavel: "Carlos", criadaEm: "10/09/2026", prazo: "20/09/2026" },
    { titulo: "Ajustar layout do dashboard", tipo: "Melhoria", prioridade: "Media", status: "Em andamento", projeto: "Projeto 1", responsavel: "Ana", criadaEm: "05/09/2026", prazo: "25/09/2026" },
    { titulo: "Documentar API", tipo: "Documentacao", prioridade: "Media", status: "Aberta", projeto: "Projeto 1", responsavel: "Cesar", criadaEm: "28/08/2026", prazo: "30/09/2026" }
];

const corpoTabela = document.getElementById("corpoTabela");
const mensagemVazia = document.getElementById("mensagemVazia");
const campoBusca = document.getElementById("campoBusca");
const botaoLimpar = document.getElementById("botaoLimpar");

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
        textoDaTabela += "<td><a href='detalhes_demanda.html'>Ver detalhes</a></td>";
        textoDaTabela += "</tr>";
    }

    corpoTabela.innerHTML = textoDaTabela;
}

// filtra pelo titulo conforme o usuario digita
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

    mostrarDemandas(demandasEncontradas);
}

campoBusca.addEventListener("input", buscar);

botaoLimpar.addEventListener("click", function () {
    campoBusca.value = "";
    mostrarDemandas(demandas);
});

mostrarDemandas(demandas);