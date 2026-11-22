// AUTOR: GUSTAVO MARTINS MISSAWA

import { Express, Request, Response } from 'express';
import oracledb from 'oracledb';
import { obterConexao } from './db';
import { Express, Request, Response } from 'express';

const demandas = [
    { prioridade: "Crítica", status: "Aberta", tipo: "Defeito", prazo: "2026-10-11" },
    { prioridade: "Alta", status: "Em andamento", tipo: "Tarefa", prazo: "2026-10-19" },
    { prioridade: "Média", status: "Concluída", tipo: "Melhoria", prazo: "2026-11-15" },
    { prioridade: "Crítica", status: "Aberta", tipo: "Defeito", prazo: "2026-11-27" },
    { prioridade: "Baixa", status: "Em revisão", tipo: "Documentação", prazo: "2026-12-03" }
];

export function configurarRotasDashboard(app: Express) {

    app.get("/dashboard", (req: Request, res: Response) => {

        try {

            // Conectar ao Oracle
            conexao = await obterConexao();

            // Buscar demandas cadastradas no banco
            const resultado = await conexao.execute(
                `SELECT
                    d.id AS "id",
                    d.titulo AS "titulo",
                    d.tipo AS "tipo",
                    d.prioridade AS "prioridade",
                    d.status AS "status",
                    u.nome AS "responsavel",
                    TO_CHAR(d.prazo_finalizacao, 'YYYY-MM-DD') AS "prazo"
                 FROM demandas d
                 LEFT JOIN usuarios u
                    ON d.responsavel_id = u.id`,
                [],
                {
                    outFormat: oracledb.OUT_FORMAT_OBJECT
                }
            );

        const demandas: any[] = resultado.rows || [];

        const total = demandas.length;

        const prioridade = {
            Crítica: 0,
            Alta: 0,
            Média: 0,
            Baixa: 0
        };

        const status = {
            Aberta: 0,
            "Em andamento": 0,
            "Em revisão": 0,
            Concluída: 0,
            Cancelada: 0
        };

        const tipo = {
            Tarefa: 0,
            Defeito: 0,
            Melhoria: 0,
            Documentação: 0
        };
            
        const matriz: Record<string, Record<string, number>> = {
            'Crítica': {
                Defeito: 0,
                Tarefa: 0,
                Melhoria: 0,
                Documentação: 0
            },

            'Alta': {
                Defeito: 0,
                Tarefa: 0,
                Melhoria: 0,
                Documentação: 0
            },

            'Média': {
                Defeito: 0,
                Tarefa: 0,
                Melhoria: 0,
                Documentação: 0
            },

            'Baixa': {
                Defeito: 0,
                Tarefa: 0,
                Melhoria: 0,
                Documentação: 0
            }
            };       

        const criticasEmAberto: typeof demandas = [];
        const proximasDoPrazo: typeof demandas = [];

        const dataAtual = new Date();

        const ano = dataAtual.getFullYear();
        const mes = String(dataAtual.getMonth() + 1).padStart(2, '0');
        const dia = String(dataAtual.getDate()).padStart(2, '0');

        const hoje = `${ano}-${mes}-${dia}`;

        const dataLimite = new Date();
        dataLimite.setDate(dataLimite.getDate() + 3);

        const anoLimite = dataLimite.getFullYear();
        const mesLimite = String(dataLimite.getMonth() + 1).padStart(2, '0');
        const diaLimite = String(dataLimite.getDate()).padStart(2, '0');

        const limite = `${anoLimite}-${mesLimite}-${diaLimite}`;
        
        const matriz: any = {
        'Crítica': { Defeito: 0, Tarefa: 0, Melhoria: 0, Documentação: 0 },
        'Alta': { Defeito: 0, Tarefa: 0, Melhoria: 0, Documentação: 0 },
        'Média': { Defeito: 0, Tarefa: 0, Melhoria: 0, Documentação: 0 },
        'Baixa': { Defeito: 0, Tarefa: 0, Melhoria: 0, Documentação: 0 }
        };

        for (let i = 0; i < demandas.length; i++) {

            const d = demandas[i];

            matriz[d.prioridade][d.tipo]++;

             //Matriz de prioridade por tipo
            if (matriz[d.prioridade] && matriz[d.prioridade][d.tipo] !== undefined) {
                matriz[d.prioridade][d.tipo]++;
                }

            // Contagem por status
            if (d.status === "Aberta") {
                status.Aberta++;
            }
            else if (d.status === "Em andamento") {
                status["Em andamento"]++;
            }
            else if (d.status === "Em revisão") {
                status["Em revisão"]++;
            }
            else if (d.status === "Concluída") {
                status.Concluída++;
            }
            else if (d.status === "Cancelada") {
                status.Cancelada++;
            }

            // Contagem por prioridade
            if (d.prioridade === "Crítica") {
                prioridade.Crítica++;
            }
            else if (d.prioridade === "Alta") {
                prioridade.Alta++;
            }
            else if (d.prioridade === "Média") {
                prioridade.Média++;
            }
            else if (d.prioridade === "Baixa") {
                prioridade.Baixa++;
            }

            // Contagem por tipo
            if (d.tipo === "Tarefa") {
                tipo.Tarefa++;
            }
            else if (d.tipo === "Defeito") {
                tipo.Defeito++;
            }
            else if (d.tipo === "Melhoria") {
                tipo.Melhoria++;
            }
            else if (d.tipo === "Documentação") {
                tipo.Documentação++;
            }

            const emAberto = d.status !== "Concluída" && d.status !== "Cancelada";

            // Demandas críticas em aberto
            if (emAberto && d.prioridade === "Crítica") {
                criticasEmAberto.push(d);
            }

            // Demandas próximas do prazo
            if (emAberto && d.prazo !== null && d.prazo >= hoje && d.prazo <= limite) {
                proximasDoPrazo.push(d);
            }
        }

        await conexao.close();
        
        return res.status(200).json({
            total,
            status,
            prioridade,
            tipo,
            matriz,
            criticasEmAberto,
            proximasDoPrazo
        });
            
     } catch (erro) {

            console.log(erro);

            return res.status(500).json({
                mensagem: "Erro ao carregar dashboard"
            });

        }
});
