const express = require("express");
const app =express();

app.use(express.json());

  const demandas = [
    { prioridade: "Crítica", status: "Aberta", tipo: "Defeito", prazo: "2026-11-09" },
    { prioridade: "Alta", status: "Em andamento", tipo: "Tarefa", prazo: "2026-11-09" },
    { prioridade: "Média", status: "Concluída", tipo: "Melhoria", prazo: "2026-11-09" },
    { prioridade: "Crítica", status: "Aberta", tipo: "Defeito", prazo: "2026-11-09" },
    { prioridade: "Baixa", status: "Em revisão", tipo: "Documentação", prazo: "2026-11-09" }
];

  const DIAS_PRAZO_PROXIMO = 7;

app.get("/dashboard", (req, res) => {
    const total = demandas.length;
    
    const prioridade = {
        Crítica: 0,
        Alta: 0,
        Média: 0,
        Baixa: 0
    };

    const status = {
        Aberta: 0,
        Em_andamento: 0,
        Em_revisão: 0,
        Concluída: 0,
        Cancelada: 0
    };

    const tipo = {
        Tarefa: 0,
        Defeito: 0,
        Melhoria: 0,
        Documentação: 0
    };
}

  const criticasEmAberto:  [];
  const proximasDoPrazo: [];

  const hoje =  "2026-11-09";
  const limite = "2026-11-12"; 


for (let i = 0; i < demandas.length; i++) {
    const d = demandas[i];
 

    porStatus[d.status] = porStatus[d.status] + 1;
    porPrioridade[d.prioridade] = porPrioridade[d.prioridade] + 1;
    porTipo[d.tipo] = porTipo[d.tipo] + 1;
 
  
    const emAberto = d.status !== "Concluída" && d.status !== "Cancelada";
 

    if (emAberto && d.prioridade === "Crítica") {
      criticasEmAberto.push(d);
    }
  
    else if (emAberto && d.prazo !== null && d.prazo >= hoje && d.prazo <= limite) {
      proximasDoPrazo.push(d);
    }
}

  res.status(200).json({
    total,
    status,
    prioridade,
    tipo,
    criticasEmAberto,
    proximasDoPrazo
  });
});


app.listen(3000, () => {
    console.log("Servidor rodando!");
});
