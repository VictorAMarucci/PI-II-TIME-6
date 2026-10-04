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


const prioridades = dashboard.prioridade.querySelectorAll(".linha");

prioridades[0].querySelector(".progresso").style.width = "0%";
prioridades[0].querySelector(".numero").textContent = "0";

prioridades[1].querySelector(".progresso").style.width = "0%";
prioridades[1].querySelector(".numero").textContent = "0";

prioridades[2].querySelector(".progresso").style.width = "0%";
prioridades[2].querySelector(".numero").textContent = "0";

prioridades[3].querySelector(".progresso").style.width = "0%";
prioridades[3].querySelector(".numero").textContent = "0";


const tipos = dashboard.tipo.querySelectorAll(".linha");

tipos[0].querySelector(".progresso").style.width = "0%";
tipos[0].querySelector(".numero").textContent = "0";

tipos[1].querySelector(".progresso").style.width = "0%";
tipos[1].querySelector(".numero").textContent = "0";

tipos[2].querySelector(".progresso").style.width = "0%";
tipos[2].querySelector(".numero").textContent = "0";

tipos[3].querySelector(".progresso").style.width = "0%";
tipos[3].querySelector(".numero").textContent = "0";


const tabelaCriticas = dashboard.criticas.querySelector("table");

const linhasCriticas =
    tabelaCriticas.querySelectorAll("tr");

for (let i = 1; i < linhasCriticas.length; i++) {

    linhasCriticas[i].querySelectorAll("td")
        .forEach(td => {
            td.textContent = "";
        });
}


const tabelaPrazos = dashboard.prazos.querySelector("table");

const linhasPrazos =
    tabelaPrazos.querySelectorAll("tr");

for (let i = 1; i < linhasPrazos.length; i++) {

    linhasPrazos[i].querySelectorAll("td")
        .forEach(td => {
            td.textContent = "";
        });
}
