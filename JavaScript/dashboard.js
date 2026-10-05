// Autor: Gustavo Martins

const dashboard = {

    total: document.querySelectorAll(".card")[0].querySelector("h3"),
    abertas: document.querySelectorAll(".card")[1].querySelector("h3"),
    andamento: document.querySelectorAll(".card")[2].querySelector("h3"),
    revisao: document.querySelectorAll(".card")[3].querySelector("h3"),
    concluidas: document.querySelectorAll(".card")[4].querySelector("h3"),
    canceladas: document.querySelectorAll(".card")[5].querySelector("h3"),

    prioridade: document.querySelectorAll(".bloco")[0],
    tipo: document.querySelectorAll(".bloco")[1],

    criticas: document.querySelectorAll(".bloco")[2],
    prazos: document.querySelectorAll(".bloco")[3]
};

dashboard.total.textContent = "0";
dashboard.abertas.textContent = "0";
dashboard.andamento.textContent = "0";
dashboard.revisao.textContent = "0";
dashboard.concluidas.textContent = "0";
dashboard.canceladas.textContent = "0";


const prioridades = dashboard.prioridade.[0].querySelectorAll(".linha");

prioridades[0].querySelector(".progresso").style.width = "0%";
prioridades[0].querySelector(".numero").textContent = "0";

prioridades[1].querySelector(".progresso").style.width = "0%";
prioridades[1].querySelector(".numero").textContent = "0";

prioridades[2].querySelector(".progresso").style.width = "0%";
prioridades[2].querySelector(".numero").textContent = "0";

prioridades[3].querySelector(".progresso").style.width = "0%";
prioridades[3].querySelector(".numero").textContent = "0";


const tipos = dashboard.tipo.[1].querySelectorAll(".linha");

tipos[0].querySelector(".progresso").style.width = "0%";
tipos[0].querySelector(".numero").textContent = "0";

tipos[1].querySelector(".progresso").style.width = "0%";
tipos[1].querySelector(".numero").textContent = "0";

tipos[2].querySelector(".progresso").style.width = "0%";
tipos[2].querySelector(".numero").textContent = "0";

tipos[3].querySelector(".progresso").style.width = "0%";
tipos[3].querySelector(".numero").textContent = "0";


const tabelaCriticas = dashboard.criticas.[2].querySelector("table");

tabelaCriticas.rows[1].cells[0].textContent = "";   
tabelaCriticas.rows[1].cells[1].textContent = ""; 
tabelaCriticas.rows[1].cells[2].textContent = "";

tabelaCriticas.rows[2].cells[0].textContent = "";
tabelaCriticas.rows[2].cells[1].textContent = "";   
tabelaCriticas.rows[2].cells[2].textContent = "";

tabelaCriticas.rows[3].cells[0].textContent = ""; 
tabelaCriticas.rows[3].cells[1].textContent = "";
tabelaCriticas.rows[3].cells[2].textContent = "";


const tabelaPrazos = dashboard.prazos.[3].querySelector("table");

tabelaPrazos.rows[1].cells[0].textContent = "";   
tabelaPrazos.rows[1].cells[1].textContent = ""; 
tabelaPrazos.rows[1].cells[2].textContent = "";

tabelaPrazos.rows[2].cells[0].textContent = "";
tabelaPrazos.rows[2].cells[1].textContent = "";   
tabelaPrazos.rows[2].cells[2].textContent = "";

tabelaPrazos.rows[3].cells[0].textContent = ""; 
tabelaPrazos.rows[3].cells[1].textContent = "";
tabelaPrazos.rows[3].cells[2].textContent = "";
