// Autor: Leonardo Fiorini
// Imports principais do Express e driver do Oracle
import { Express, Request, Response } from 'express';
import oracledb from 'oracledb';
// Helpers internos do projeto para banco, autenticação e feriados
import { obterConexao } from './db';
import { autenticar, verificarPerfil } from './auth';
import { buscarFeriadosNacionais } from './feriados';

// Listas fixas com os valores aceitos para tipo e prioridade
const TIPOS_VALIDOS = ['Tarefa', 'Defeito', 'Melhoria', 'Documentacao'];
const PRIORIDADES_VALIDAS = ['Critica', 'Alta', 'Media', 'Baixa'];

// Registra todas as rotas relacionadas a projetos e demandas no app Express
export function configurarRotasDemandas(app: Express) {
    // Buscar projetos no Oracle
    app.get('/projetos', async (req: Request, res: Response) => {
        // Variável fora do try para conseguir fechar a conexão no finally
        let conexao: any;
        try {
            // Abre conexão com o banco
            conexao = await obterConexao();
            // Busca todos os projetos ordenados por ID
            const resultado = await conexao.execute(
                `SELECT id, nome FROM projetos ORDER BY id ASC`,
                [],
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );

            // Padroniza o retorno independente de o Oracle devolver maiúscula ou minúscula
            const projetos = (resultado.rows || []).map((row: any) => ({
                id: row.ID ?? row.id,
                nome: row.NOME ?? row.nome
            }));

            // Devolve a lista de projetos com status 200 (OK)
            return res.status(200).json(projetos);
        } catch (erro) {
            // Loga o erro real no terminal para ajudar a debugar
            console.error('Erro ao buscar projetos no Oracle:', erro);
            // Retorna mensagem genérica pro cliente não ver detalhes internos
            return res.status(500).json({ mensagem: 'Erro ao buscar projetos no banco de dados.' });
        } finally {
            // Garante que a conexão seja fechada mesmo se der erro
            if (conexao) {
                // Ignora erro caso a conexão já tenha caído ou fechado
                try { await conexao.close(); } catch (_) {}
            }
        }
    });

    // Cadastrar demanda no Oracle
    // Só Administrador e Líder de Projeto podem criar demandas
    app.post(
    '/demandas',
    autenticar,
    verificarPerfil('Administrador', 'Líder de Projeto'),
    async (req: Request, res: Response) => {
        // Pega os campos enviados no corpo da requisição
        const {
            titulo,
            descricao,
            tipo,
            prioridade,
            projeto,
            responsavel,
            prazoFinalizacao
        } = req.body;

        // Valida se os campos obrigatórios vieram preenchidos e não são só espaços
        if (
            typeof titulo !== 'string' || !titulo.trim() ||
            typeof descricao !== 'string' || !descricao.trim() ||
            !tipo || !prioridade || !projeto
        ) {
            return res.status(400).json({
                mensagem: 'Preencha todos os campos obrigatórios.'
            });
        }

        // Confere se o tipo está dentro das opções permitidas
        if (!TIPOS_VALIDOS.includes(tipo)) {
            return res.status(400).json({
                mensagem: 'Tipo de demanda inválido.'
            });
        }

        // Confere se a prioridade está dentro das opções permitidas
        if (!PRIORIDADES_VALIDAS.includes(prioridade)) {
            return res.status(400).json({
                mensagem: 'Prioridade inválida.'
            });
        }

        // Converte e valida o ID do projeto (tem que ser inteiro positivo)
        const projetoId = Number(projeto);
        if (!Number.isInteger(projetoId) || projetoId <= 0) {
            return res.status(400).json({
                mensagem: 'Projeto inválido.'
            });
        }

        // Responsável é opcional; se vier informado, valida se é um inteiro positivo
        let responsavelId: number | null = null;
        if (responsavel !== undefined && responsavel !== null && responsavel !== '') {
            responsavelId = Number(responsavel);
            if (!Number.isInteger(responsavelId) || responsavelId <= 0) {
                return res.status(400).json({
                    mensagem: 'Responsável inválido.'
                });
            }
        }

        // Prazo também é opcional; quando informado, valida formato, data real e feriado
        let prazo: Date | null = null;
        if (prazoFinalizacao !== undefined && prazoFinalizacao !== null && prazoFinalizacao !== '') {
            // Exige o padrão ISO de data (ano-mês-dia)
            if (
                typeof prazoFinalizacao !== 'string' ||
                !/^\d{4}-\d{2}-\d{2}$/.test(prazoFinalizacao)
            ) {
                return res.status(400).json({
                    mensagem: 'Prazo inválido. Utilize AAAA-MM-DD.'
                });
            }
            // Usa UTC na validação para evitar problema de fuso horário virar o dia
            const data = new Date(prazoFinalizacao + 'T00:00:00Z');

            // Checa se a data existe de verdade (ex.: 31 de fevereiro não passa)
            if (
                isNaN(data.getTime()) ||
                data.toISOString().substring(0, 10) !== prazoFinalizacao
            ) {
                return res.status(400).json({
                    mensagem: 'Data de finalização inválida.'
                });
            }

            // Consulta os feriados nacionais do ano do prazo informado
            try {
                const feriados = await buscarFeriadosNacionais(data.getUTCFullYear());

                // Verifica se a data escolhida está na lista de feriados
                const ehFeriado = feriados.some(
                    feriado => feriado.date === prazoFinalizacao
                );

                // Impede o cadastro da demanda em um feriado nacional
                if (ehFeriado) {
                    return res.status(400).json({
                        mensagem: 'O prazo de finalização não pode ser um feriado nacional.'
                    });
                }

            } catch (erro) {
                // Se a API/serviço de feriados falhar, retorna 503 (serviço indisponível)
                console.error('Erro ao consultar feriados nacionais:', erro);

                return res.status(503).json({
                    mensagem: 'Não foi possível validar o prazo. Tente novamente mais tarde.'
                });
            }

            // Cria o objeto Date local para salvar no banco
            prazo = new Date(`${prazoFinalizacao}T00:00:00`);
        }

        let conexao: any;
        try {
            conexao = await obterConexao();

            // Verifica se o projeto existe no banco antes de tentar vincular
            const projRes = await conexao.execute(
                `SELECT id FROM projetos WHERE id = :id`,
                { id: projetoId },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );
            if (!projRes.rows || projRes.rows.length === 0) {
                return res.status(400).json({
                    mensagem: 'Projeto não encontrado.'
                });
            }

            // Usuário autenticado anexado pelo middleware de autenticação
            const usuario = (req as any).usuario;

            // Líder de Projeto só pode cadastrar demanda em projeto que ele participa
            if (usuario.perfil === 'Líder de Projeto') {
                const vinculoRes = await conexao.execute(
                    `SELECT projeto_id
                    FROM membros_projeto
                    WHERE projeto_id = :projetoId
                    AND usuario_id = :usuarioId`,
                    {
                        projetoId,
                        usuarioId: usuario.id
                    },
                    { outFormat: oracledb.OUT_FORMAT_OBJECT }
                );

                // Se não achou vínculo na tabela membros_projeto, bloqueia com 403
                if (!vinculoRes.rows || vinculoRes.rows.length === 0) {
                    return res.status(403).json({
                        mensagem: 'Você não possui vínculo com este projeto.'
                    });
                }
            }

            // Se tiver responsável, confere se o usuário existe na tabela usuarios
            if (responsavelId !== null) {
                const userRes = await conexao.execute(
                    `SELECT id FROM usuarios WHERE id = :id`,
                    { id: responsavelId },
                    { outFormat: oracledb.OUT_FORMAT_OBJECT }
                );
                if (!userRes.rows || userRes.rows.length === 0) {
                    return res.status(400).json({
                        mensagem: 'Responsável não encontrado.'
                    });
                }
            }

            // Usa a mesma data/hora para criação e última atualização no cadastro inicial
            const dataAtual = new Date();

            // Insere a nova demanda já com status 'Aberta' e retorna o ID gerado
            const insertRes = await conexao.execute(
                `INSERT INTO demandas (
                    titulo,
                    descricao,
                    tipo,
                    prioridade,
                    projeto_id,
                    responsavel_id,
                    status,
                    data_criacao,
                    ultima_atualizacao,
                    prazo_finalizacao
                ) VALUES (
                    :titulo,
                    :descricao,
                    :tipo,
                    :prioridade,
                    :projetoId,
                    :responsavelId,
                    :status,
                    :dataCriacao,
                    :ultimaAtualizacao,
                    :prazoFinalizacao
                ) RETURNING id INTO :id`,
                {
                    titulo: titulo.trim(),
                    descricao: descricao.trim(),
                    tipo,
                    prioridade,
                    projetoId,
                    responsavelId,
                    status: 'Aberta',
                    dataCriacao: dataAtual,
                    ultimaAtualizacao: dataAtual,
                    prazoFinalizacao: prazo,
                    id: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT }
                },
                { autoCommit: true }
            );

            // Extrai o ID retornado pelo Oracle (pode vir como array ou valor direto)
            const novoId = Array.isArray((insertRes.outBinds as any)?.id)
                ? (insertRes.outBinds as any).id[0]
                : (insertRes.outBinds as any)?.id;

            // Monta o objeto da demanda criada para devolver na resposta
            const novaDemanda = {
                id: novoId,
                titulo: titulo.trim(),
                descricao: descricao.trim(),
                tipo,
                prioridade,
                projeto: projetoId,
                responsavel: responsavelId,
                status: 'Aberta',
                dataCriacao: dataAtual,
                ultimaAtualizacao: dataAtual,
                prazoFinalizacao: prazo
            };

            // 201 Created indica que o registro foi criado com sucesso
            return res.status(201).json({
                mensagem: 'Demanda cadastrada com sucesso!',
                demanda: novaDemanda
            });
        } catch (erro) {
            console.error('Erro ao cadastrar demanda no Oracle:', erro);
            return res.status(500).json({ mensagem: 'Erro ao cadastrar demanda no banco de dados.' });
        } finally {
            if (conexao) {
                try { await conexao.close(); } catch (_) {}
            }
        }
    });

    // Autor: Lucas da mata Prado
    // Editar uma demanda existente no Oracle
    
    app.put(
        '/demandas/:id',
        autenticar,
        verificarPerfil('Administrador', 'Líder de Projeto', 'Membro da Equipe'),
        async (req: Request, res: Response) => {
            // Converte o parâmetro :id da URL para número
            const id = Number(req.params.id);
            const usuario = (req as any).usuario;

            // Status permitidos no fluxo da demanda
            const STATUS_VALIDOS = [
                'Aberta',
                'Em andamento',
                'Em revisao',
                'Concluida',
                'Cancelada'
            ];

            // Normaliza os status para evitar problemas com letras maiúsculas e acentos
            const normalizarStatus = (valor: string) =>
                valor
                    .trim()
                    .toLocaleLowerCase('pt-BR')
                    .normalize('NFD')
                    .replace(/[\u0300-\u036f]/g, '');

            // Define quais mudanças de status são válidas para cada perfil
            const transicaoPermitida = (
                anterior: string,
                novo: string,
                perfil: string
            ) => {
                const atual = normalizarStatus(anterior);
                const destino = normalizarStatus(novo);

                // Manter o mesmo status é permitido
                if (atual === destino) return true;

                // Membro da equipe só avança de aberta -> em andamento -> em revisao
                if (perfil === 'Membro da Equipe') {
                    return (
                        (atual === 'aberta' && destino === 'em andamento') ||
                        (atual === 'em andamento' && destino === 'em revisao')
                    );
                }

                // Líder/Admin podem cancelar qualquer demanda ainda não concluída
                if (destino === 'cancelada' && atual !== 'concluida') {
                    return true;
                }

                // Fluxo padrão para Líder/Admin (inclusive voltar de em revisao para em andamento)
                return (
                    (atual === 'aberta' && destino === 'em andamento') ||
                    (atual === 'em andamento' && destino === 'em revisao') ||
                    (atual === 'em revisao' &&
                        (destino === 'concluida' || destino === 'em andamento'))
                );
            };

            // Valida se o ID passado na rota é válido
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ mensagem: 'ID inválido.' });
            }

            // Novo status é obrigatório para qualquer perfil na edição
            const { status } = req.body;

            if (typeof status !== 'string' || !status.trim()) {
                return res.status(400).json({
                    mensagem: 'Informe o novo status.'
                });
            }

            // Busca a grafia oficial do status correspondente
            const statusNovo = STATUS_VALIDOS.find(
                s => normalizarStatus(s) === normalizarStatus(status)
            );

            // Se não bater com nenhum status válido, rejeita a requisição
            if (!statusNovo) {
                return res.status(400).json({
                    mensagem: 'Status inválido.'
                });
            }

            let conexao: any;

            try {
                conexao = await obterConexao();

                // Busca os dados atuais da demanda antes de aplicar alterações
                const demandaRes = await conexao.execute(
                    `SELECT id, data_criacao, projeto_id, responsavel_id,
                            status, titulo, descricao, tipo, prioridade,
                            prazo_finalizacao
                    FROM demandas
                    WHERE id = :id`,
                    { id },
                    { outFormat: oracledb.OUT_FORMAT_OBJECT }
                );

                // Se não existir demanda com esse ID, devolve 404
                if (!demandaRes.rows || demandaRes.rows.length === 0) {
                    return res.status(404).json({
                        mensagem: 'Demanda não encontrada.'
                    });
                }

                // Guarda o registro atual para comparar depois e checar permissões
                const demanda: any = demandaRes.rows[0];
                const perfil = usuario.perfil;
                const usuarioId = usuario.id;

                // PERMISSÕES DO MEMBRO DA EQUIPE
                if (perfil === 'Membro da Equipe') {

                    // Só pode mexer em demanda atribuída a ele mesmo
                    if (Number(demanda.RESPONSAVEL_ID) !== Number(usuarioId)) {
                        return res.status(403).json({
                            mensagem: 'Você só pode alterar o status de demandas atribuídas a você.'
                        });
                    }

                    // Valida se a transição de status é permitida para o perfil
                    if (!transicaoPermitida(demanda.STATUS, statusNovo, perfil)) {
                        return res.status(403).json({
                            mensagem: 'Você não tem permissão para realizar essa transição de status.'
                        });
                    }

                    const ultimaAtualizacao = new Date();

                    // Atualiza apenas status e data da última atualização
                    await conexao.execute(
                        `UPDATE demandas
                        SET status = :status,
                            ultima_atualizacao = :ultimaAtualizacao
                        WHERE id = :id`,
                        { id, status: statusNovo, ultimaAtualizacao }
                    );

                    // Se o status mudou de fato, registra no histórico
                    if (normalizarStatus(demanda.STATUS) !== normalizarStatus(statusNovo)) {
                        await conexao.execute(
                            `INSERT INTO historico_demandas
                            (demanda_id, usuario_id, campo_alterado,
                            valor_anterior, valor_novo)
                            VALUES (:demandaId, :usuarioId, :campo,
                                    :anterior, :novo)`,
                            {
                                demandaId: id,
                                usuarioId,
                                campo: 'status',
                                anterior: demanda.STATUS,
                                novo: statusNovo
                            }
                        );
                    }

                    // Confirma a transação no Oracle
                    await conexao.commit();

                    // Membro da equipe encerra aqui (só altera status)
                    return res.status(200).json({
                        mensagem: 'Status da demanda atualizado com sucesso!',
                        status: statusNovo
                    });
                }

                // CAMPOS OBRIGATÓRIOS PARA ADMINISTRADOR E LÍDER
                const {
                    titulo,
                    descricao,
                    tipo,
                    prioridade,
                    projeto,
                    responsavel,
                    prazoFinalizacao
                } = req.body;

                // Valida campos obrigatórios
                if (
                    typeof titulo !== 'string' || !titulo.trim() ||
                    typeof descricao !== 'string' || !descricao.trim() ||
                    !tipo || !prioridade || !projeto
                ) {
                    return res.status(400).json({
                        mensagem: 'Preencha todos os campos obrigatórios.'
                    });
                }

                // Valida tipo da demanda
                if (!TIPOS_VALIDOS.includes(tipo)) {
                    return res.status(400).json({
                        mensagem: 'Tipo de demanda inválido.'
                    });
                }

                // Valida prioridade da demanda
                if (!PRIORIDADES_VALIDAS.includes(prioridade)) {
                    return res.status(400).json({
                        mensagem: 'Prioridade inválida.'
                    });
                }

                // Valida ID do projeto
                const projetoId = Number(projeto);

                if (!Number.isInteger(projetoId) || projetoId <= 0) {
                    return res.status(400).json({
                        mensagem: 'Projeto inválido.'
                    });
                }

                // Valida responsável opcional
                let responsavelId: number | null = null;

                if (responsavel !== undefined && responsavel !== null && responsavel !== '') {
                    responsavelId = Number(responsavel);

                    if (!Number.isInteger(responsavelId) || responsavelId <= 0) {
                        return res.status(400).json({
                            mensagem: 'Responsável inválido.'
                        });
                    }
                }

                // Valida prazo opcional e checa feriados nacionais
                let prazo: Date | null = null;

                if (prazoFinalizacao !== undefined && prazoFinalizacao !== null && prazoFinalizacao !== '') {
                    // Verifica formato AAAA-MM-DD
                    if (
                        typeof prazoFinalizacao !== 'string' ||
                        !/^\d{4}-\d{2}-\d{2}$/.test(prazoFinalizacao)
                    ) {
                        return res.status(400).json({
                            mensagem: 'Prazo inválido. Utilize AAAA-MM-DD.'
                        });
                    }

                    const data = new Date(prazoFinalizacao + 'T00:00:00Z');

                    // Garante que a data é real
                    if (
                        isNaN(data.getTime()) ||
                        data.toISOString().substring(0, 10) !== prazoFinalizacao
                    ) {
                        return res.status(400).json({
                            mensagem: 'Data de finalização inválida.'
                        });
                    }

                    // Consulta os feriados nacionais do ano do prazo informado
                    try {
                        const feriados = await buscarFeriadosNacionais(data.getUTCFullYear());

                        // Verifica se a data escolhida está na lista de feriados
                        const ehFeriado = feriados.some(
                            feriado => feriado.date === prazoFinalizacao
                        );

                        // Impede o cadastro da demanda em um feriado nacional
                        if (ehFeriado) {
                            return res.status(400).json({
                                mensagem: 'O prazo de finalização não pode ser um feriado nacional.'
                            });
                        }

                    } catch (erro) {
                        console.error('Erro ao consultar feriados nacionais:', erro);

                        return res.status(503).json({
                            mensagem: 'Não foi possível validar o prazo. Tente novamente mais tarde.'
                        });
                    }

                    // Converte para Date local para gravar no banco
                    prazo = new Date(`${prazoFinalizacao}T00:00:00`);
                }

                // VALIDAR TRANSIÇÃO DE STATUS
                if (!transicaoPermitida(demanda.STATUS, statusNovo, perfil)) {
                    return res.status(400).json({
                        mensagem: 'Transição de status não permitida.'
                    });
                }

                // VALIDAR VÍNCULO DO LÍDER COM OS PROJETOS
                if (perfil === 'Líder de Projeto') {
                    // Busca vínculo tanto no projeto atual quanto no novo (caso troque de projeto)
                    const vinculos = await conexao.execute(
                        `SELECT projeto_id
                        FROM membros_projeto
                        WHERE usuario_id = :usuarioId
                        AND projeto_id IN (:projetoAtual, :projetoNovo)`,
                        {
                            usuarioId,
                            projetoAtual: demanda.PROJETO_ID,
                            projetoNovo: projetoId
                        },
                        { outFormat: oracledb.OUT_FORMAT_OBJECT }
                    );

                    // Extrai os IDs de projeto que o líder realmente participa
                    const projetosVinculados = (vinculos.rows || []).map(
                        (r: any) => Number(r.PROJETO_ID)
                    );

                    // Exige vínculo nos dois projetos para evitar mover demanda para projeto fora do escopo
                    if (
                        !projetosVinculados.includes(Number(demanda.PROJETO_ID)) ||
                        !projetosVinculados.includes(projetoId)
                    ) {
                        return res.status(403).json({
                            mensagem: 'Você não possui vínculo com um dos projetos envolvidos.'
                        });
                    }
                }

                // Confere se o projeto informado existe
                const projRes = await conexao.execute(
                    `SELECT id FROM projetos WHERE id = :id`,
                    { id: projetoId },
                    { outFormat: oracledb.OUT_FORMAT_OBJECT }
                );

                if (!projRes.rows || projRes.rows.length === 0) {
                    return res.status(400).json({
                        mensagem: 'Projeto não encontrado.'
                    });
                }

                // Confere se o responsável informado existe
                if (responsavelId !== null) {
                    const userRes = await conexao.execute(
                        `SELECT id FROM usuarios WHERE id = :id`,
                        { id: responsavelId },
                        { outFormat: oracledb.OUT_FORMAT_OBJECT }
                    );

                    if (!userRes.rows || userRes.rows.length === 0) {
                        return res.status(400).json({
                            mensagem: 'Responsável não encontrado.'
                        });
                    }
                }

                const ultimaAtualizacao = new Date();

                // ATUALIZAR DEMANDA
                await conexao.execute(
                    `UPDATE demandas
                    SET titulo = :titulo,
                        descricao = :descricao,
                        tipo = :tipo,
                        prioridade = :prioridade,
                        projeto_id = :projetoId,
                        responsavel_id = :responsavelId,
                        status = :status,
                        ultima_atualizacao = :ultimaAtualizacao,
                        prazo_finalizacao = :prazoFinalizacao
                    WHERE id = :id`,
                    {
                        id,
                        titulo: titulo.trim(),
                        descricao: descricao.trim(),
                        tipo,
                        prioridade,
                        projetoId,
                        responsavelId,
                        status: statusNovo,
                        ultimaAtualizacao,
                        prazoFinalizacao: prazo
                    }
                );

                // REGISTRAR ALTERAÇÕES NO HISTÓRICO
                // Lista de pares [nome_do_campo, valor_antigo, valor_novo]
                const alteracoes = [
                    ['titulo', demanda.TITULO, titulo.trim()],
                    ['descricao', demanda.DESCRICAO, descricao.trim()],
                    ['tipo', demanda.TIPO, tipo],
                    ['prioridade', demanda.PRIORIDADE, prioridade],
                    ['projeto_id', demanda.PROJETO_ID, projetoId],
                    ['responsavel_id', demanda.RESPONSAVEL_ID, responsavelId],
                    ['status', demanda.STATUS, statusNovo],
                    ['prazo_finalizacao', demanda.PRAZO_FINALIZACAO, prazo]
                ];

                // Percorre os campos e grava log apenas do que realmente mudou
                for (const [campo, anterior, novo] of alteracoes) {
                    // Converte para string (ou null) para comparar sem erro de tipo
                    const valorAnterior = anterior == null ? null : String(anterior);
                    const valorNovo = novo == null ? null : String(novo);

                    if (valorAnterior !== valorNovo) {
                        await conexao.execute(
                            `INSERT INTO historico_demandas
                            (demanda_id, usuario_id, campo_alterado,
                            valor_anterior, valor_novo)
                            VALUES (:demandaId, :usuarioId, :campo,
                                    :anterior, :novo)`,
                            {
                                demandaId: id,
                                usuarioId,
                                campo,
                                // Limita a 1000 caracteres para não estourar o tamanho da coluna no banco
                                anterior: valorAnterior?.substring(0, 1000) ?? null,
                                novo: valorNovo?.substring(0, 1000) ?? null
                            }
                        );
                    }
                }

                // Salva tudo de uma vez (update + registros de histórico)
                await conexao.commit();

                // Retorna a demanda atualizada mantendo a data de criação original
                return res.status(200).json({
                    mensagem: 'Demanda atualizada com sucesso!',
                    demanda: {
                        id,
                        titulo: titulo.trim(),
                        descricao: descricao.trim(),
                        tipo,
                        prioridade,
                        projeto: projetoId,
                        responsavel: responsavelId,
                        status: statusNovo,
                        dataCriacao: demanda.DATA_CRIACAO,
                        ultimaAtualizacao,
                        prazoFinalizacao: prazo
                    }
                });

            } catch (erro) {
                // Desfaz alterações parciais se algo falhar no meio do caminho
                if (conexao) {
                    try { await conexao.rollback(); } catch (_) {}
                }

                console.error('Erro ao atualizar demanda no Oracle:', erro);

                return res.status(500).json({
                    mensagem: 'Erro ao atualizar demanda no banco de dados.'
                });

            } finally {
                if (conexao) {
                    try { await conexao.close(); } catch (_) {}
                }
            }
        }
    );


    // app.get demandas (listagem com filtros e busca) AUTOR: Eduardo Monteiro de Castro da Fonseca

    app.get(
        '/demandas',
        autenticar,
        verificarPerfil('Administrador', 'Líder de Projeto', 'Membro da Equipe'),
        async (req: Request, res: Response) => {

            // Dados do usuário logado vindos do token/middleware
            const usuario = (req as any).usuario;

            // Lê e padroniza os filtros enviados via query string
            const busca = String(req.query.busca || '').trim().toLowerCase();
            const status = String(req.query.status || '').trim().toLowerCase();
            const prioridade = String(req.query.prioridade || '').trim().toLowerCase();
            const tipo = String(req.query.tipo || '').trim().toLowerCase();
            const projetoFiltro = String(req.query.projeto || '').trim();
            const responsavelFiltro = String(req.query.responsavel || '').trim();

            // Garante que os filtros numéricos não venham com texto inválido
            if (projetoFiltro !== '' && isNaN(Number(projetoFiltro))) {
                return res.status(400).json({ mensagem: 'Projeto inválido.' });
            }

            if (responsavelFiltro !== '' && isNaN(Number(responsavelFiltro))) {
                return res.status(400).json({ mensagem: 'Responsável inválido.' });
            }

            let conexao: any;

            try {
                conexao = await obterConexao();

                // Base da consulta SQL; "WHERE 1 = 1" facilita concatenar filtros depois
                let sql = `
                    SELECT
                        d.id,
                        d.titulo,
                        d.descricao,
                        d.tipo,
                        d.prioridade,
                        d.status,
                        d.projeto_id,
                        d.responsavel_id,
                        d.data_criacao,
                        d.prazo_finalizacao
                    FROM demandas d
                    WHERE 1 = 1
                `;

                // Parâmetros nomeados da query Oracle
                const binds: Record<string, any> = {};

                // Normaliza o perfil para garantir que casa independentemente de maiúsculas/minúsculas/acentos
                const perfilNormalizado = usuario.perfil
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "")
                    .toLowerCase();

                // APLICAÇÃO CORRETA DA HIERARQUIA NO BANCO DE DADOS:
                if (perfilNormalizado === 'lider de projeto') {
                    // Líder vê demandas dos projetos em que está vinculado
                    sql += `
                        AND d.projeto_id IN (
                            SELECT mp.projeto_id 
                            FROM membros_projeto mp 
                            WHERE mp.usuario_id = :usuarioId
                        )
                    `;
                    binds.usuarioId = Number(usuario.id);

                } else if (perfilNormalizado === 'membro da equipe') {
                    // Membro vê demandas dos seus projetos ou as que estão atribuídas a ele
                    sql += `
                        AND (
                            d.projeto_id IN (
                                SELECT mp.projeto_id 
                                FROM membros_projeto mp 
                                WHERE mp.usuario_id = :usuarioId
                            )
                            OR d.responsavel_id = :usuarioId
                        )
                    `;
                    binds.usuarioId = Number(usuario.id);
                }
                // Se for Administrador ('administrador'), não adiciona nenhuma restrição (vê tudo)

                // Ordena pelo ID crescente para manter a ordem de criação
                sql += ` ORDER BY d.id ASC`;

                // Executa a busca principal das demandas
                const demandasRes = await conexao.execute(sql, binds, {
                    outFormat: oracledb.OUT_FORMAT_OBJECT
                });

                // Busca projetos e usuários para mapear os nomes na resposta final
                const projetosRes = await conexao.execute(`SELECT id, nome FROM projetos`, [], { outFormat: oracledb.OUT_FORMAT_OBJECT });
                const usuariosRes = await conexao.execute(`SELECT id, nome FROM usuarios`, [], { outFormat: oracledb.OUT_FORMAT_OBJECT });

                // Usa array vazio como fallback caso o banco não retorne linhas
                const projetos = projetosRes.rows || [];
                const usuarios = usuariosRes.rows || [];

                // Normaliza os campos das demandas vindas do banco
                const demandas = (demandasRes.rows || []).map((r: any) => ({
                    id: r.ID ?? r.id,
                    titulo: r.TITULO ?? r.titulo ?? '',
                    descricao: r.DESCRICAO ?? r.descricao ?? '',
                    tipo: r.TIPO ?? r.tipo ?? '',
                    prioridade: r.PRIORIDADE ?? r.prioridade ?? '',
                    status: r.STATUS ?? r.status ?? '',
                    projetoId: Number(r.PROJETO_ID ?? r.projeto_id),
                    responsavelId: (r.RESPONSAVEL_ID ?? r.responsavel_id) == null ? null : Number(r.RESPONSAVEL_ID ?? r.responsavel_id),
                    dataCriacao: r.DATA_CRIACAO ?? r.data_criacao,
                    prazoFinalizacao: r.PRAZO_FINALIZACAO ?? r.prazo_finalizacao
                }));

                // Array final que vai receber só as demandas que baterem com os filtros
                const resultado: any[] = [];

                // Aplica os filtros de status, prioridade, tipo, projeto, responsável e texto de busca
                for (let i = 0; i < demandas.length; i++) {
                    const d = demandas[i];
                    let passa = true;

                    // Cada "if" desqualifica o item se não bater com o filtro informado
                    if (status !== '' && d.status.toLowerCase() !== status) passa = false;
                    if (prioridade !== '' && d.prioridade.toLowerCase() !== prioridade) passa = false;
                    if (tipo !== '' && d.tipo.toLowerCase() !== tipo) passa = false;
                    if (projetoFiltro !== '' && d.projetoId !== Number(projetoFiltro)) passa = false;
                    if (responsavelFiltro !== '' && d.responsavelId !== Number(responsavelFiltro)) passa = false;

                    // Busca textual no título ou na descrição
                    if (busca !== '') {
                        const noTitulo = d.titulo.toLowerCase().includes(busca);
                        const naDescricao = d.descricao.toLowerCase().includes(busca);
                        if (!noTitulo && !naDescricao) passa = false;
                    }

                    // Se passou em todos os filtros, monta o item com nomes legíveis
                    if (passa) {
                        const projetoEncontrado = projetos.find((p: any) => Number(p.ID ?? p.id) === d.projetoId);
                        const usuarioEncontrado = d.responsavelId != null ? usuarios.find((u: any) => Number(u.ID ?? u.id) === d.responsavelId) : null;

                        // Não devolve "descricao" nessa listagem resumida
                        resultado.push({
                            id: d.id,
                            titulo: d.titulo,
                            tipo: d.tipo,
                            prioridade: d.prioridade,
                            status: d.status,
                            projeto: projetoEncontrado ? (projetoEncontrado.NOME ?? projetoEncontrado.nome) : 'Sem Projeto',
                            responsavel: usuarioEncontrado ? (usuarioEncontrado.NOME ?? usuarioEncontrado.nome) : 'Não atribuído',
                            dataCriacao: d.dataCriacao,
                            prazoFinalizacao: d.prazoFinalizacao
                        });
                    }
                }

                // Retorna a lista filtrada com status 200
                return res.status(200).json(resultado);

            } catch (erro) {
                console.error('Erro ao listar demandas no Oracle:', erro);
                return res.status(500).json({
                    mensagem: 'Erro ao consultar demandas no banco de dados.'
                });
            } finally {
                // Fecha a conexão ao finalizar a requisição
                if (conexao) {
                    try {
                        await conexao.close();
                    } catch (_) {}
                }
            }
        }
    );
    
    // Buscar usuários no Oracle para preencher selects
    // Buscar usuários vinculados a um projeto específico
    app.get('/projetos/:id/membros', autenticar, async (req: Request, res: Response) => {
        const projetoId = Number(req.params.id);

        if (!Number.isInteger(projetoId) || projetoId <= 0) {
            return res.status(400).json({ mensagem: 'ID do projeto inválido.' });
        }

        let conexao: any;
        try {
            conexao = await obterConexao();
            const resultado = await conexao.execute(
                `SELECT u.id, u.nome, u.email, u.perfil
                 FROM usuarios u
                 JOIN membros_projeto mp ON mp.usuario_id = u.id
                 WHERE mp.projeto_id = :projetoId
                 ORDER BY u.nome ASC`,
                { projetoId },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );

            const usuarios = (resultado.rows || []).map((row: any) => ({
                id: row.ID ?? row.id,
                nome: row.NOME ?? row.nome,
                email: row.EMAIL ?? row.email,
                perfil: row.PERFIL ?? row.perfil
            }));

            return res.status(200).json(usuarios);
        } catch (erro) {
            console.error('Erro ao buscar membros do projeto:', erro);
            return res.status(500).json({ mensagem: 'Erro ao buscar membros do banco de dados.' });
        } finally {
            if (conexao) {
                try { await conexao.close(); } catch (_) {}
            }
        }
    });


    // Funcao app.get demandas id feita por Victor Marucci
    // Rota que busca os detalhes de uma demanda específica pelo ID
app.get(
        '/demandas/:id',
        autenticar, // Primeiro vê se o cara tá logado mesmo
        verificarPerfil('Administrador', 'Líder de Projeto', 'Membro da Equipe'), // Só deixa passar quem tem um desses cargos
        async (req: Request, res: Response) => {

            // Converte o ID da URL pra número e pega os dados de quem tá fazendo a chamada
            const id = Number(req.params.id);
            const usuario = (req as any).usuario;

            // Se o ID não for inteiro positivo, já barra na hora sem ir pro banco
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({
                    error: 'ID inválido'
                });
            }

            let conexao: any;

            try {
                // Abre a conexão com o Oracle
                conexao = await obterConexao();

                // Monta a consulta puxando dados da demanda + nome do projeto e do responsável
                let sql = `
                    SELECT
                        d.id,
                        d.titulo,
                        d.descricao,
                        d.tipo,
                        d.prioridade,
                        d.projeto_id,
                        p.nome AS projeto_nome,
                        d.responsavel_id,
                        u.nome AS responsavel_nome,
                        d.status,
                        d.data_criacao,
                        d.ultima_atualizacao,
                        d.prazo_finalizacao
                    FROM demandas d
                    LEFT JOIN projetos p ON p.id = d.projeto_id
                    LEFT JOIN usuarios u ON u.id = d.responsavel_id
                    WHERE d.id = :id
                `;

                const binds: Record<string, any> = { id };

                // Líder de Projeto só enxerga demandas de projetos que ele faz parte
                if (usuario.perfil === 'Líder de Projeto') {
                    sql += `
                        AND EXISTS (
                            SELECT 1
                            FROM membros_projeto mp
                            WHERE mp.projeto_id = d.projeto_id
                            AND mp.usuario_id = :usuarioId
                        )
                    `;
                    binds.usuarioId = usuario.id;

                // Membro da Equipe só vê demandas dos projetos dele ou que estejam atribuídas a ele
                } else if (usuario.perfil === 'Membro da Equipe') {
                    sql += `
                        AND (
                            EXISTS (
                                SELECT 1
                                FROM membros_projeto mp
                                WHERE mp.projeto_id = d.projeto_id
                                AND mp.usuario_id = :usuarioId
                            )
                            OR d.responsavel_id = :usuarioId
                        )
                    `;
                    binds.usuarioId = usuario.id;
                }
                // Admin passa sem filtro extra e vê qualquer demanda

                const result = await conexao.execute(
                    sql,
                    binds,
                    { outFormat: oracledb.OUT_FORMAT_OBJECT }
                );

                // Se não achou nada, ou não existe ou o usuário não tem permissão pra ver
                if (!result.rows || result.rows.length === 0) {
                    return res.status(404).json({
                        error: 'Demanda não encontrada'
                    });
                }

                const d: any = result.rows[0];

                return res.status(200).json({
                    id: d.ID ?? d.id,
                    titulo: d.TITULO ?? d.titulo,
                    descricao: d.DESCRICAO ?? d.descricao,
                    tipo: d.TIPO ?? d.tipo,
                    prioridade: d.PRIORIDADE ?? d.prioridade,
                    projetoId: d.PROJETO_ID ?? d.projeto_id,
                    projeto: d.PROJETO_NOME ?? d.projeto_nome ?? 'Sem Projeto',
                    responsavelId: d.RESPONSAVEL_ID ?? d.responsavel_id,
                    responsavel: d.RESPONSAVEL_NOME ?? d.responsavel_nome ?? 'Não atribuído',
                    status: d.STATUS ?? d.status,
                    dataCriacao: d.DATA_CRIACAO ?? d.data_criacao,
                    ultimaAtualizacao: d.ULTIMA_ATUALIZACAO ?? d.ultima_atualizacao,
                    prazoFinalizacao: d.PRAZO_FINALIZACAO ?? d.prazo_finalizacao
                });

            } catch (erro) {
                // Loga o erro real no console e manda uma mensagem genérica pro cliente
                console.error('Erro ao buscar demanda por ID no Oracle:', erro);

                return res.status(500).json({
                    error: 'Erro ao consultar demanda no banco de dados'
                });

            } finally {
                // Fecha a conexão no fim (dando certo ou não) pra não vazar conexão aberta
                if (conexao) {
                    try {
                        await conexao.close();
                    } catch (_) {}
                }
            }
        }
    );


    
    // Autor: Victor Marucci
    // Consultar o histórico de alterações de uma demanda
    app.get(
        '/demandas/:id/historico',

        // Verifica se o usuário está autenticado
        autenticar,

        // Permite que os três perfis consultem o histórico
        verificarPerfil('Administrador', 'Líder de Projeto', 'Membro da Equipe'),

        async (req: Request, res: Response) => {

            // Recupera o ID da demanda informado na URL
            const id = Number(req.params.id);

            // Recupera os dados do usuário autenticado
            const usuario = (req as any).usuario;

            // Verifica se o ID é um número inteiro e positivo
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({
                    mensagem: 'ID inválido.'
                });
            }

            let conexao: any;

            try {
                // Abre uma conexão com o banco de dados Oracle
                conexao = await obterConexao();

                // Consulta a demanda para verificar se ela existe
                
                // Consulta a demanda para verificar se ela existe
                let sqlDemanda = `
                    SELECT id
                    FROM demandas
                    WHERE id = :id
                `;

                // Armazena os parâmetros utilizados na consulta
                const binds: Record<string, any> = { id };

                // Verifica as permissões do Líder de Projeto
                // Ele só pode consultar demandas dos projetos aos quais está vinculado
                if (usuario.perfil === 'Líder de Projeto') {
                    sqlDemanda += `
                        AND projeto_id IN (
                            SELECT projeto_id
                            FROM membros_projeto
                            WHERE usuario_id = :usuarioId
                        )
                    `;

                    binds.usuarioId = usuario.id;

                // Verifica as permissões do Membro da Equipe
                // Ele pode consultar demandas dos projetos aos quais está vinculado
                // ou demandas atribuídas diretamente a ele
                } else if (usuario.perfil === 'Membro da Equipe') {
                    sqlDemanda += `
                        AND (
                            projeto_id IN (
                                SELECT projeto_id
                                FROM membros_projeto
                                WHERE usuario_id = :usuarioId
                            )
                            OR responsavel_id = :usuarioId
                        )
                    `;

                    binds.usuarioId = usuario.id;
                }

                // Executa a consulta para verificar se o usuário tem acesso
                // O Administrador não recebe restrições adicionais
                const demandaRes = await conexao.execute(
                    sqlDemanda,
                    binds,
                    { outFormat: oracledb.OUT_FORMAT_OBJECT }
                );


                // Se a demanda não existir ou o usuário não tiver permissão,
                // interrompe a execução e retorna uma mensagem de erro
                if (!demandaRes.rows || demandaRes.rows.length === 0) {
                    return res.status(404).json({
                        mensagem: 'Demanda não encontrada ou sem permissão de acesso.'
                    });
                }

                // Consulta os registros do histórico da demanda
                // Faz a junção com a tabela usuarios para recuperar o nome
                // de quem realizou cada alteração
                // E já traz tudo em ordem cronológica pra ficar fácil de ler na tela
                const historicoRes = await conexao.execute(
                    `SELECT
                        h.id,
                        h.demanda_id,
                        h.usuario_id,
                        u.nome AS nome_usuario,
                        h.campo_alterado,
                        h.valor_anterior,
                        h.valor_novo,
                        h.data_alteracao
                    FROM historico_demandas h
                    INNER JOIN usuarios u ON u.id = h.usuario_id
                    WHERE h.demanda_id = :id

                    -- Organiza as alterações da mais antiga para a mais recente
                    ORDER BY h.data_alteracao ASC, h.id ASC`,
                    { id },
                    { outFormat: oracledb.OUT_FORMAT_OBJECT }
                );

                // Organiza os dados retornados pelo Oracle
                // e padroniza os nomes das propriedades para utilização no frontend
                const historico = (historicoRes.rows || []).map((h: any) => ({
                    id: h.ID ?? h.id,
                    demandaId: h.DEMANDA_ID ?? h.demanda_id,
                    usuarioId: h.USUARIO_ID ?? h.usuario_id,
                    nomeUsuario: h.NOME_USUARIO ?? h.nome_usuario,
                    campoAlterado: h.CAMPO_ALTERADO ?? h.campo_alterado,
                    valorAnterior: h.VALOR_ANTERIOR ?? h.valor_anterior,
                    valorNovo: h.VALOR_NOVO ?? h.valor_novo,
                    dataAlteracao: h.DATA_ALTERACAO ?? h.data_alteracao
                }));

                // Retorna a lista de alterações em formato JSON
                // Caso ainda não existam alterações, retorna uma lista vazia
                return res.status(200).json(historico);

            } catch (erro) {
                // Exibe o erro no terminal para facilitar a identificação do problema
                console.error('Erro ao consultar histórico da demanda:', erro);

                // Retorna uma resposta de erro ao frontend
                return res.status(500).json({
                    mensagem: 'Erro ao consultar o histórico no banco de dados.'
                });

            } finally {
                // Encerra a conexão com o Oracle, mesmo quando ocorre algum erro
                if (conexao) {
                    try {
                        await conexao.close();
                    } catch (_) {}
                }
            }
        }
    );


    // Funcao app.get demandas id comentarios feita por Victor Marucci
    // Rota que lista todos os comentários feitos numa demanda
    app.get(
        '/demandas/:id/comentarios',
        autenticar, // Garante que tá autenticado
        verificarPerfil('Administrador', 'Líder de Projeto', 'Membro da Equipe'), // Perfis liberados pra ver
        async (req: Request, res: Response) => {

            // Pega o ID da demanda e quem tá chamando a rota
            const id = Number(req.params.id);
            const usuario = (req as any).usuario;

            // Valida o ID antes de consultar o banco
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({
                    error: 'ID inválido'
                });
            }

            let conexao: any;

            try {
                // Conecta no Oracle
                conexao = await obterConexao();

                // Base pra checar se a demanda existe
                let sqlDemanda = `
                    SELECT id
                    FROM demandas
                    WHERE id = :id
                `;

                const binds: Record<string, any> = { id };

                // Líder só pode ver demandas dos projetos dele
                if (usuario.perfil === 'Líder de Projeto') {
                    sqlDemanda += `
                        AND EXISTS (
                            SELECT 1
                            FROM membros_projeto mp
                            WHERE mp.projeto_id = demandas.projeto_id
                            AND mp.usuario_id = :usuarioId
                        )
                    `;
                    binds.usuarioId = usuario.id;

                // Membro só pode ver se for do projeto ou responsável pela demanda
                } else if (usuario.perfil === 'Membro da Equipe') {
                    sqlDemanda += `
                        AND (
                            EXISTS (
                                SELECT 1
                                FROM membros_projeto mp
                                WHERE mp.projeto_id = demandas.projeto_id
                                AND mp.usuario_id = :usuarioId
                            )
                            OR demandas.responsavel_id = :usuarioId
                        )
                    `;
                    binds.usuarioId = usuario.id;
                }

                const demandaRes = await conexao.execute(
                    sqlDemanda,
                    binds,
                    { outFormat: oracledb.OUT_FORMAT_OBJECT }
                );

                // Se não achou a demanda (ou não tem acesso), devolve 404
                if (!demandaRes.rows || demandaRes.rows.length === 0) {
                    return res.status(404).json({
                        error: 'Demanda não encontrada'
                    });
                }

                // Busca os comentários da demanda já puxando o nome de quem escreveu (LEFT JOIN pra não sumir se usuário não existir)
                const comRes = await conexao.execute(
                    `SELECT
                        c.id,
                        c.demanda_id,
                        c.usuario_id,
                        c.texto,
                        c.data_criacao,
                        u.nome AS nome_usuario
                    FROM comentarios c
                    LEFT JOIN usuarios u ON u.id = c.usuario_id
                    WHERE c.demanda_id = :id
                    ORDER BY c.id ASC`,
                    { id },
                    { outFormat: oracledb.OUT_FORMAT_OBJECT }
                );

                // Formata cada comentário pro formato que o frontend espera
                const comentariosComNome = (comRes.rows || []).map((c: any) => ({
                    id: c.ID ?? c.id,
                    demandaId: c.DEMANDA_ID ?? c.demanda_id,
                    usuarioId: c.USUARIO_ID ?? c.usuario_id,
                    texto: c.TEXTO ?? c.texto,
                    dataCriacao: c.DATA_CRIACAO ?? c.data_criacao,
                    nomeUsuario: c.NOME_USUARIO ?? c.nome_usuario ?? 'Usuário desconhecido'
                }));

                // Devolve a lista (vazia ou cheia) com status 200
                return res.status(200).json(comentariosComNome);

            } catch (erro) {
                console.error('Erro ao buscar comentários no Oracle:', erro);

                return res.status(500).json({
                    error: 'Erro ao consultar comentários no banco de dados'
                });

            } finally {
                // Fecha a conexão sempre pra não deixar pendurada
                if (conexao) {
                    try {
                        await conexao.close();
                    } catch (_) {}
                }
            }
        }
    );

    // Funcao app.post demandas id comentarios feita por Victor Marucci
    // Rota que salva um comentário novo na demanda
   app.post(
    '/demandas/:id/comentarios',
    autenticar, // Verifica se o usuário está autenticado
    verificarPerfil('Administrador', 'Líder de Projeto', 'Membro da Equipe'), // Permite apenas os perfis autorizados
        async (req: Request, res: Response) => {

            // Pega o ID da demanda pela URL e os dados do usuário logado na requisição
            const id = Number(req.params.id);
            const usuario = (req as any).usuario;
            const usuarioId = usuario.id;

            // Valida se o ID informado é um número inteiro positivo antes de consultar o banco
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({
                    error: 'ID inválido'
                });
            }

            const { texto } = req.body;

            // Garante que o comentário foi enviado como texto e não está vazio
            // Ou seja, não deixa passar só espaço em branco nem outro tipo que não seja string
            if (typeof texto !== 'string' || texto.trim().length === 0) {
                return res.status(400).json({
                    error: 'O comentário não pode ser vazio'
                });
            }

            let conexao: any;

            try {
                // Abre a conexão com o banco
                conexao = await obterConexao();

                // Consulta base para verificar se a demanda existe
                let sql = `
                    SELECT id
                    FROM demandas
                    WHERE id = :id
                `;

                const binds: any = { id };

                // Se for Líder de Projeto,restringe apenas as demandas dos projetos em que ele participa
                if (usuario.perfil === 'Líder de Projeto') {
                    sql += `
                        AND projeto_id IN (
                            SELECT projeto_id
                            FROM membros_projeto
                            WHERE usuario_id = :usuarioId
                        )
                    `;
                    binds.usuarioId = usuarioId;

                // Se for Membro da Equipe consegue comentar se fizer parte do projeto ou se for o responsavel pela demanda
                } else if (usuario.perfil === 'Membro da Equipe') {
                    sql += `
                        AND (
                            projeto_id IN (
                                SELECT projeto_id
                                FROM membros_projeto
                                WHERE usuario_id = :usuarioId
                            )
                            OR responsavel_id = :usuarioId
                        )
                    `;
                    binds.usuarioId = usuarioId;
                }
                // Administrador não recebe filtro extra, podendo comentar em qualquer demanda

                const demandaRes = await conexao.execute(
                    sql,
                    binds,
                    { outFormat: oracledb.OUT_FORMAT_OBJECT }
                );

                // Caso não retorne registros, a demanda não existe ou o usuário não tem acesso a ela
                if (!demandaRes.rows || demandaRes.rows.length === 0) {
                    return res.status(404).json({
                        error: 'Demanda não encontrada ou sem permissão de acesso'
                    });
                }

                // Prepara a data atual e remove espaços desnecessários nas pontas do texto
                const dataCriacao = new Date();
                const textoLimpo = texto.trim();

                // Insere o comentário no banco e já recupera o ID gerado automaticamente
                // autoCommit: true já salva direto no banco sem precisar dar commit separado
                const insertRes = await conexao.execute(
                    `INSERT INTO comentarios (
                        demanda_id,
                        usuario_id,
                        texto,
                        data_criacao
                    ) VALUES (
                        :demandaId,
                        :usuarioId,
                        :texto,
                        :dataCriacao
                    ) RETURNING id INTO :id`,
                    {
                        demandaId: id,
                        usuarioId,
                        texto: textoLimpo,
                        dataCriacao,
                        id: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT }
                    },
                    { autoCommit: true }
                );

                // Extrai o ID retornado pelo Oracle
                // Às vezes vem como array e às vezes como número direto, então já trata os dois jeitos
                const novoId = Array.isArray((insertRes.outBinds as any)?.id)
                    ? (insertRes.outBinds as any).id[0]
                    : (insertRes.outBinds as any)?.id;

                // Monta o objeto do comentário recém-criado para devolver na resposta
                const novoComentario = {
                    id: novoId,
                    demandaId: id,
                    usuarioId,
                    texto: textoLimpo,
                    dataCriacao
                };

                // Retorna status 201 com a confirmação e os dados salvos
                return res.status(201).json({
                    mensagem: 'Comentário cadastrado com sucesso!',
                    comentario: novoComentario
                });

            } catch (erro) {
                // Registra o erro técnico no console e devolve uma mensagem de error
                console.error('Erro ao inserir comentário no Oracle:', erro);

                return res.status(500).json({
                    error: 'Erro ao cadastrar comentário no banco de dados'
                });

            } finally {
                // Garante que a conexão com o banco seja encerrada mesmo se ocorrer algum erro
                if (conexao) {
                    try {
                        await conexao.close();
                    } catch (_) {}
                }
            }
        }
    );
}
