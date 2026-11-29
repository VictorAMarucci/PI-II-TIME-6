// AUTOR: GUSTAVO MARTINS MISSAWA

// Importa os tipos utilizados para configurar as rotas e trabalhar com requisições e respostas.
import { Express, Request, Response } from 'express';
// Biblioteca utilizada para trabalhar com a conexão e os recursos do Oracle.
import oracledb from 'oracledb';
// Importa a função responsável por obter uma conexão com o banco de dados.
import { obterConexao } from './db';

// Deixa o texto sem acento e minúsculo.
// Serve para comparar "Crítica" (banco estrutura.sql) com "Critica" (formulário cadastro.html) como sendo o mesmo valor.
function semAcento(texto: any): string {
    return String(texto || '')
        .normalize('NFD')    //NFD:Normalization Form D,significa a separação de letra e acento.
        .replace(/[\u0300-\u036f]/g, '')    //Apaga os acentos que ficaram soltos.
        .toLowerCase()
        .trim();
}

// Descobre o nome oficial (com acento) de um valor que veio do banco.
// Se não achar nenhum igual, devolve vazio.
// Procura um valor na lista e retorna sua versão padronizada, preservando a escrita oficial.
function acharNome(valor: any, lista: string[]): string {
    // Normaliza o valor recebido antes de comparar.
    const procurado = semAcento(valor);

    // Percorre todos os valores disponíveis na lista.
    for (let i = 0; i < lista.length; i++) {
        // Compara os valores já normalizados.
        if (semAcento(lista[i]) === procurado) {
            return lista[i];
        }
    }

    // Retorna uma string vazia caso nenhum valor correspondente seja encontrado.
    return '';
}

// Configura a rota responsável por fornecer os dados do dashboard.
export function configurarRotasDashboard(app: Express) {

    // Rota GET que retorna todos os indicadores e as listas utilizadas na tela do dashboard.
    app.get("/dashboard", async (req: Request, res: Response) => {

        // Variável que fica fora do try para o finally conseguir fechar a conexão, mesmo se der erro.
        let conexao: oracledb.Connection | undefined;

        try {

            // Conectar ao Oracle
            conexao = await obterConexao();

            // Buscar demandas cadastradas no banco
            // Consulta as demandas e seus responsáveis, relacionando as tabelas pelo ID do responsável.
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
                    // Retorna os registros como objetos, permitindo acessar os campos pelo nome.
                    outFormat: oracledb.OUT_FORMAT_OBJECT
                }
            );

            // Armazena as demandas retornadas pela consulta.
            const demandas: any[] = resultado.rows || [];

            // Calcula a quantidade total de demandas cadastradas.
            const total = demandas.length;

            // Listas com os nomes oficiais
            // Define os valores aceitos para cada classificação exibida no dashboard.
            const listaPrioridades = ['Crítica', 'Alta', 'Média', 'Baixa'];
            const listaStatus = ['Aberta', 'Em andamento', 'Em revisão', 'Concluída', 'Cancelada'];
            const listaTipos = ['Tarefa', 'Defeito', 'Melhoria', 'Documentação'];

            // Contadores (todos começam em zero)
            // Estruturas que armazenam a quantidade de demandas em cada categoria.
            const prioridade: Record<string, number> = {};
            const status: Record<string, number> = {};
            const tipo: Record<string, number> = {};
            // Matriz que relaciona cada prioridade com os tipos de demanda.
            const matriz: Record<string, Record<string, number>> = {};

            // Inicializa os contadores de prioridade e as combinações da matriz.
            //A Lista de prioridade e a de tipo,juntas,calculam quantas demandas são "críticas" e do tipo "defeito".
            for (let i = 0; i < listaPrioridades.length; i++) {
                prioridade[listaPrioridades[i]] = 0;
                matriz[listaPrioridades[i]] = {};

                // Cria um contador para cada tipo dentro de cada prioridade.
                for (let j = 0; j < listaTipos.length; j++) {
                    matriz[listaPrioridades[i]][listaTipos[j]] = 0;
                }
            }

            // Inicializa os contadores de status.
            for (let i = 0; i < listaStatus.length; i++) {
                status[listaStatus[i]] = 0;
            }

            // Inicializa os contadores de tipo.
            for (let i = 0; i < listaTipos.length; i++) {
                tipo[listaTipos[i]] = 0;
            }

            // Listas que receberão as demandas críticas em aberto e as próximas do prazo.
            const criticasEmAberto: any[] = [];
            const proximasDoPrazo: any[] = [];

            // Data de hoje no formato AAAA-MM-DD
            // Monta a data atual com mês e dia sempre representados por dois dígitos.
            const dataAtual = new Date();

            const ano = dataAtual.getFullYear();
            const mes = String(dataAtual.getMonth() + 1).padStart(2, '0');
            const dia = String(dataAtual.getDate()).padStart(2, '0');

            // Junta as partes da data no formato utilizado na consulta.
            const hoje = `${ano}-${mes}-${dia}`;

            // Data de hoje + 3 dias
            // Define o limite para identificar demandas com prazo próximo.
            const dataLimite = new Date();
            dataLimite.setDate(dataLimite.getDate() + 3);

            // Separa ano, mês e dia da data limite.
            const anoLimite = dataLimite.getFullYear();
            const mesLimite = String(dataLimite.getMonth() + 1).padStart(2, '0');
            const diaLimite = String(dataLimite.getDate()).padStart(2, '0');

            // Monta a data limite no mesmo formato da data atual.
            const limite = `${anoLimite}-${mesLimite}-${diaLimite}`;

            // Percorre todas as demandas para atualizar os indicadores do dashboard.
            for (let i = 0; i < demandas.length; i++) {

                // Guarda a demanda atual para facilitar o acesso aos seus dados.
                const d = demandas[i];

                // Converte o que veio do banco para o nome oficial (com acento)
                // Padroniza prioridade, status e tipo para evitar diferenças de escrita.
                const nomePrioridade = acharNome(d.prioridade, listaPrioridades);
                const nomeStatus = acharNome(d.status, listaStatus);
                const nomeTipo = acharNome(d.tipo, listaTipos);

                // Troca os valores da demanda pelos nomes oficiais para que a tela sempre receba tudo padronizado
                d.prioridade = nomePrioridade || d.prioridade;
                d.status = nomeStatus || d.status;
                d.tipo = nomeTipo || d.tipo;

                // Contagem por prioridade
                // Incrementa o contador da prioridade correspondente.
                if (nomePrioridade) {
                    prioridade[nomePrioridade]++;
                }

                // Contagem por status
                // Incrementa o contador do status correspondente.
                if (nomeStatus) {
                    status[nomeStatus]++;
                }

                // Contagem por tipo
                // Incrementa o contador do tipo correspondente.
                if (nomeTipo) {
                    tipo[nomeTipo]++;
                }

                // Matriz de prioridade por tipo. 
                // Registra a combinação entre a prioridade e o tipo da demanda.
                if (nomePrioridade && nomeTipo) {
                    matriz[nomePrioridade][nomeTipo]++;
                }

                // Considera em aberto toda demanda que não foi concluída nem cancelada.
                const emAberto =
                    nomeStatus !== 'Concluída' &&
                    nomeStatus !== 'Cancelada';

                // Demandas críticas em aberto
                // Adiciona à lista as demandas que ainda estão abertas e possuem prioridade crítica.
                if (emAberto && nomePrioridade === 'Crítica') {
                    criticasEmAberto.push(d);
                }

                // Demandas próximas do prazo (de hoje até 3 dias).
                // Verifica se a demanda está em aberto e possui prazo dentro do período definido.Demandas sem prazo e com validade vencida(prazo menor que hoje) são ignoradas.
                if (
                    emAberto &&
                    d.prazo &&
                    d.prazo >= hoje &&
                    d.prazo <= limite
                ) {
                    proximasDoPrazo.push(d);
                }
            }

            // Retorna todos os indicadores e listas calculados para preencher o dashboard.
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

            // Exibe o erro no terminal para auxiliar na identificação de problemas.
            console.log(erro);

            // Retorna uma resposta de erro caso ocorra algum problema ao carregar os dados.
            return res.status(500).json({
                mensagem: "Erro ao carregar dashboard"
            });

        } finally {

            // Fecha a conexão com o Oracle, caso ela tenha sido aberta.
            if (conexao) {
                await conexao.close();
            }

        }
    });
}
