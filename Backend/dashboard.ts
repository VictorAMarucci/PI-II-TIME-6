// AUTOR: GUSTAVO MARTINS MISSAWA

import { Express, Request, Response } from 'express';
import oracledb from 'oracledb';
import { obterConexao } from './db';

// Tira acento e deixa minúsculo, para comparar "Crítica" com "Critica"
function semAcento(texto: any): string {
    return String(texto || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
}

// Descobre o nome oficial (com acento) de um valor que veio do banco.Se não achar nenhum igual, devolve vazio.
function acharNome(valor: any, lista: string[]): string {
    const procurado = semAcento(valor);

    for (let i = 0; i < lista.length; i++) {
        if (semAcento(lista[i]) === procurado) {
            return lista[i];
        }
    }

    return '';
}

export function configurarRotasDashboard(app: Express) {

    app.get("/dashboard", async (req: Request, res: Response) => {

        let conexao: oracledb.Connection | undefined;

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

            // Listas com os nomes oficiais
            const listaPrioridades = ['Crítica', 'Alta', 'Média', 'Baixa'];
            const listaStatus = ['Aberta', 'Em andamento', 'Em revisão', 'Concluída', 'Cancelada'];
            const listaTipos = ['Tarefa', 'Defeito', 'Melhoria', 'Documentação'];

            // Contadores (todos começam em zero)
            const prioridade: Record<string, number> = {};
            const status: Record<string, number> = {};
            const tipo: Record<string, number> = {};
            const matriz: Record<string, Record<string, number>> = {};

            for (let i = 0; i < listaPrioridades.length; i++) {
                prioridade[listaPrioridades[i]] = 0;
                matriz[listaPrioridades[i]] = {};

                for (let j = 0; j < listaTipos.length; j++) {
                    matriz[listaPrioridades[i]][listaTipos[j]] = 0;
                }
            }

            for (let i = 0; i < listaStatus.length; i++) {
                status[listaStatus[i]] = 0;
            }

            for (let i = 0; i < listaTipos.length; i++) {
                tipo[listaTipos[i]] = 0;
            }

            const criticasEmAberto: any[] = [];
            const proximasDoPrazo: any[] = [];

            // Data de hoje no formato AAAA-MM-DD
            const dataAtual = new Date();

            const ano = dataAtual.getFullYear();
            const mes = String(dataAtual.getMonth() + 1).padStart(2, '0');
            const dia = String(dataAtual.getDate()).padStart(2, '0');

            const hoje = `${ano}-${mes}-${dia}`;

            // Data de hoje + 3 dias
            const dataLimite = new Date();
            dataLimite.setDate(dataLimite.getDate() + 3);

            const anoLimite = dataLimite.getFullYear();
            const mesLimite = String(dataLimite.getMonth() + 1).padStart(2, '0');
            const diaLimite = String(dataLimite.getDate()).padStart(2, '0');

            const limite = `${anoLimite}-${mesLimite}-${diaLimite}`;

            for (let i = 0; i < demandas.length; i++) {

                const d = demandas[i];

                // Converte para o nome oficial (com acento)
                const nomePrioridade = acharNome(d.prioridade, listaPrioridades);
                const nomeStatus = acharNome(d.status, listaStatus);
                const nomeTipo = acharNome(d.tipo, listaTipos);

                // Troca os valores da demanda pelos nomes oficiais,
                // assim a tela sempre recebe tudo padronizado
                d.prioridade = nomePrioridade || d.prioridade;
                d.status = nomeStatus || d.status;
                d.tipo = nomeTipo || d.tipo;

                // Contagem por prioridade
                if (nomePrioridade) {
                    prioridade[nomePrioridade]++;
                }

                // Contagem por status
                if (nomeStatus) {
                    status[nomeStatus]++;
                }

                // Contagem por tipo
                if (nomeTipo) {
                    tipo[nomeTipo]++;
                }

                // Matriz de prioridade por tipo
                if (nomePrioridade && nomeTipo) {
                    matriz[nomePrioridade][nomeTipo]++;
                }

                const emAberto =
                    nomeStatus !== 'Concluída' &&
                    nomeStatus !== 'Cancelada';

                // Demandas críticas em aberto
                if (emAberto && nomePrioridade === 'Crítica') {
                    criticasEmAberto.push(d);
                }

                // Demandas próximas do prazo (de hoje até 3 dias)
                if (
                    emAberto &&
                    d.prazo &&
                    d.prazo >= hoje &&
                    d.prazo <= limite
                ) {
                    proximasDoPrazo.push(d);
                }
            }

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

        } finally {

            if (conexao) {
                await conexao.close();
            }

        }
    });
}
