/* AUTOR: VITOR MARUCCI */

/* recupera os parametros da URL */
const parametros = new URLSearchParams(window.location.search);

/* recupera o id da demanda */
const id = Number(parametros.get("id"));

/* procura a demanda pelo id */
const demandaEncontrada = window.demandas.find(
    demanda => demanda.id === id
);

/* verifica se a demanda foi encontrada */
if (demandaEncontrada) {

    /* preenche o titulo */
    document.getElementById("tituloDemanda").textContent =
        demandaEncontrada.titulo;

    /* preenche a descricao */
    document.getElementById("descricaoDemanda").textContent =
        demandaEncontrada.descricao;

    /* preenche os dados da tabela */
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
        demandaEncontrada.criadaEm;

    document.getElementById("atualizadaEm").textContent =
        demandaEncontrada.atualizadaEm;

    document.getElementById("prazo").textContent =
        demandaEncontrada.prazo;

} else {

    /* mostra uma mensagem caso a demanda nao exista */
    document.getElementById("mensagemErro").textContent =
        "Demanda não encontrada. Volte para a listagem.";
}