/* AUTOR: GUSTAVO MARTINS */

/* Recupera as tabelas do dashboard */
const dashboard = {

    geral: document.getElementById("tabelaGeral"),

    prioridade: document.getElementById("tabelaPrioridade"),

    tipo: document.getElementById("tabelaTipo"),

    criticas: document.getElementById("tabelaCriticas"),

    prazos: document.getElementById("tabelaPrazos")

};


/* TABELA: VISÃO GERAL */

/* Zera as quantidades das quatro prioridades */
for (let i = 1; i <= 4; i++) {

    for (let j = 1; j <= 5; j++) {

        dashboard.geral.rows[i].cells[j].textContent = "0";

    }

}

/* Zera a linha dos totais */
for (let j = 1; j <= 5; j++) {

    dashboard.geral.rows[5].cells[j].textContent = "0";

}


/* TABELA: POR PRIORIDADE */

/* Zera a quantidade de cada prioridade */
const prioridades = dashboard.prioridade.querySelectorAll("tr");

prioridades[1].cells[1].textContent = "0";
prioridades[2].cells[1].textContent = "0";
prioridades[3].cells[1].textContent = "0";
prioridades[4].cells[1].textContent = "0";


/* TABELA: POR TIPO */

/* Zera a quantidade de cada tipo */
const tipos = dashboard.tipo.querySelectorAll("tr");

tipos[1].cells[1].textContent = "0";
tipos[2].cells[1].textContent = "0";
tipos[3].cells[1].textContent = "0";
tipos[4].cells[1].textContent = "0";


/* TABELA: CRÍTICAS EM ABERTO */

/* Recupera a tabela */
const tabelaCriticas = dashboard.criticas;

/* Limpa os dados das três demandas de exemplo */
tabelaCriticas.rows[1].cells[0].textContent = "";
tabelaCriticas.rows[1].cells[1].textContent = "";
tabelaCriticas.rows[1].cells[2].textContent = "";

tabelaCriticas.rows[2].cells[0].textContent = "";
tabelaCriticas.rows[2].cells[1].textContent = "";
tabelaCriticas.rows[2].cells[2].textContent = "";

tabelaCriticas.rows[3].cells[0].textContent = "";
tabelaCriticas.rows[3].cells[1].textContent = "";
tabelaCriticas.rows[3].cells[2].textContent = "";


/* TABELA: PRAZOS PRÓXIMOS DO FIM */

/* Recupera a tabela */
const tabelaPrazos = dashboard.prazos;

/* Limpa os dados das três demandas de exemplo */
tabelaPrazos.rows[1].cells[0].textContent = "";
tabelaPrazos.rows[1].cells[1].textContent = "";
tabelaPrazos.rows[1].cells[2].textContent = "";

tabelaPrazos.rows[2].cells[0].textContent = "";
tabelaPrazos.rows[2].cells[1].textContent = "";
tabelaPrazos.rows[2].cells[2].textContent = "";

tabelaPrazos.rows[3].cells[0].textContent = "";
tabelaPrazos.rows[3].cells[1].textContent = "";
tabelaPrazos.rows[3].cells[2].textContent = "";