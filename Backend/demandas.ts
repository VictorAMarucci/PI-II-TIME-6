// Autor: Leonardo Fiorini
import { Express, Request, Response } from 'express';
import oracledb from 'oracledb';
import { conectarOracle } from './db';

const TIPOS_VALIDOS = ['Tarefa', 'Defeito', 'Melhoria', 'Documentação'];
const PRIORIDADES_VALIDAS = ['Crítica', 'Alta', 'Média', 'Baixa'];

export function configurarRotasDemandas(app: Express) {
    // Buscar projetos no Oracle
    app.get('/projetos', async (req: Request, res: Response) => {
        let conexao: any;
        try {
            conexao = await conectarOracle();
            const resultado = await conexao.execute(
                `SELECT id, nome FROM projetos ORDER BY id ASC`,
                [],
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );

            const projetos = (resultado.rows || []).map((row: any) => ({
                id: row.ID ?? row.id,
                nome: row.NOME ?? row.nome
            }));

            return res.status(200).json(projetos);
        } catch (erro) {
            console.error('Erro ao buscar projetos no Oracle:', erro);
            return res.status(500).json({ mensagem: 'Erro ao buscar projetos no banco de dados.' });
        } finally {
            if (conexao) {
                try { await conexao.close(); } catch (_) {}
            }
        }
    });

    // Cadastrar demanda no Oracle
    app.post('/demandas', async (req: Request, res: Response) => {
        const {
            titulo,
            descricao,
            tipo,
            prioridade,
            projeto,
            responsavel,
            prazoFinalizacao
        } = req.body;

        if (
            typeof titulo !== 'string' || !titulo.trim() ||
            typeof descricao !== 'string' || !descricao.trim() ||
            !tipo || !prioridade || !projeto
        ) {
            return res.status(400).json({
                mensagem: 'Preencha todos os campos obrigatórios.'
            });
        }

        if (!TIPOS_VALIDOS.includes(tipo)) {
            return res.status(400).json({
                mensagem: 'Tipo de demanda inválido.'
            });
        }

        if (!PRIORIDADES_VALIDAS.includes(prioridade)) {
            return res.status(400).json({
                mensagem: 'Prioridade inválida.'
            });
        }

        const projetoId = Number(projeto);
        if (!Number.isInteger(projetoId) || projetoId <= 0) {
            return res.status(400).json({
                mensagem: 'Projeto inválido.'
            });
        }

        let responsavelId: number | null = null;
        if (responsavel !== undefined && responsavel !== null && responsavel !== '') {
            responsavelId = Number(responsavel);
            if (!Number.isInteger(responsavelId) || responsavelId <= 0) {
                return res.status(400).json({
                    mensagem: 'Responsável inválido.'
                });
            }
        }

        let prazo: string | null = null;
        if (prazoFinalizacao !== undefined && prazoFinalizacao !== null && prazoFinalizacao !== '') {
            if (
                typeof prazoFinalizacao !== 'string' ||
                !/^\d{4}-\d{2}-\d{2}$/.test(prazoFinalizacao)
            ) {
                return res.status(400).json({
                    mensagem: 'Prazo inválido. Utilize AAAA-MM-DD.'
                });
            }
            const data = new Date(prazoFinalizacao + 'T00:00:00Z');
            if (
                isNaN(data.getTime()) ||
                data.toISOString().substring(0, 10) !== prazoFinalizacao
            ) {
                return res.status(400).json({
                    mensagem: 'Data de finalização inválida.'
                });
            }
            prazo = prazoFinalizacao;
        }

        let conexao: any;
        try {
            conexao = await conectarOracle();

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

            const dataAtual = new Date().toISOString();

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
                    status: 'aberta',
                    dataCriacao: dataAtual,
                    ultimaAtualizacao: dataAtual,
                    prazoFinalizacao: prazo,
                    id: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT }
                },
                { autoCommit: true }
            );

            const novoId = Array.isArray((insertRes.outBinds as any)?.id)
                ? (insertRes.outBinds as any).id[0]
                : (insertRes.outBinds as any)?.id;

            const novaDemanda = {
                id: novoId,
                titulo: titulo.trim(),
                descricao: descricao.trim(),
                tipo,
                prioridade,
                projeto: projetoId,
                responsavel: responsavelId,
                status: 'aberta',
                dataCriacao: dataAtual,
                ultimaAtualizacao: dataAtual,
                prazoFinalizacao: prazo
            };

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
    app.put('/demandas/:id', async (req: Request, res: Response) => {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                mensagem: 'ID inválido.'
            });
        }

        const {
            titulo,
            descricao,
            tipo,
            prioridade,
            projeto,
            responsavel,
            prazoFinalizacao,
            status
        } = req.body;

        if (
            typeof titulo !== 'string' || !titulo.trim() ||
            typeof descricao !== 'string' || !descricao.trim() ||
            !tipo || !prioridade || !projeto ||
            typeof status !== 'string' || !status.trim()
        ) {
            return res.status(400).json({
                mensagem: 'Preencha todos os campos obrigatórios.'
            });
        }

        if (!TIPOS_VALIDOS.includes(tipo)) {
            return res.status(400).json({
                mensagem: 'Tipo de demanda inválido.'
            });
        }

        if (!PRIORIDADES_VALIDAS.includes(prioridade)) {
            return res.status(400).json({
                mensagem: 'Prioridade inválida.'
            });
        }

        const projetoId = Number(projeto);
        if (!Number.isInteger(projetoId) || projetoId <= 0) {
            return res.status(400).json({
                mensagem: 'Projeto inválido.'
            });
        }

        let responsavelId: number | null = null;
        if (responsavel !== undefined && responsavel !== null && responsavel !== '') {
            responsavelId = Number(responsavel);
            if (!Number.isInteger(responsavelId) || responsavelId <= 0) {
                return res.status(400).json({
                    mensagem: 'Responsável inválido.'
                });
            }
        }

        let prazo: string | null = null;
        if (prazoFinalizacao !== undefined && prazoFinalizacao !== null && prazoFinalizacao !== '') {
            if (
                typeof prazoFinalizacao !== 'string' ||
                !/^\d{4}-\d{2}-\d{2}$/.test(prazoFinalizacao)
            ) {
                return res.status(400).json({
                    mensagem: 'Prazo inválido. Utilize AAAA-MM-DD.'
                });
            }

            const data = new Date(prazoFinalizacao + 'T00:00:00Z');
            if (
                isNaN(data.getTime()) ||
                data.toISOString().substring(0, 10) !== prazoFinalizacao
            ) {
                return res.status(400).json({
                    mensagem: 'Data de finalização inválida.'
                });
            }

            prazo = prazoFinalizacao;
        }

        let conexao: any;
        try {
            conexao = await conectarOracle();

            const demandaRes = await conexao.execute(
                `SELECT id, data_criacao FROM demandas WHERE id = :id`,
                { id },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );
            if (!demandaRes.rows || demandaRes.rows.length === 0) {
                return res.status(404).json({
                    mensagem: 'Demanda não encontrada.'
                });
            }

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

            const ultimaAtualizacao = new Date().toISOString();
            const statusLimpo = status.trim();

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
                    status: statusLimpo,
                    ultimaAtualizacao,
                    prazoFinalizacao: prazo
                },
                { autoCommit: true }
            );

            const demandaAtualizada = {
                id,
                titulo: titulo.trim(),
                descricao: descricao.trim(),
                tipo,
                prioridade,
                projeto: projetoId,
                responsavel: responsavelId,
                status: statusLimpo,
                dataCriacao: (demandaRes.rows[0] as any).DATA_CRIACAO ?? (demandaRes.rows[0] as any).data_criacao,
                ultimaAtualizacao,
                prazoFinalizacao: prazo
            };

            return res.status(200).json({
                mensagem: 'Demanda atualizada com sucesso!',
                demanda: demandaAtualizada
            });
        } catch (erro) {
            console.error('Erro ao atualizar demanda no Oracle:', erro);
            return res.status(500).json({ mensagem: 'Erro ao atualizar demanda no banco de dados.' });
        } finally {
            if (conexao) {
                try { await conexao.close(); } catch (_) {}
            }
        }
    });

    // app.get demandas (listagem com filtros e busca) AUTOR: Eduardo Monteiro de Castro da Fonseca
    app.get('/demandas', async (req: Request, res: Response) => {
        const busca = String(req.query.busca || '').trim().toLowerCase();
        const status = String(req.query.status || '').trim().toLowerCase();
        const prioridade = String(req.query.prioridade || '').trim().toLowerCase();
        const tipo = String(req.query.tipo || '').trim().toLowerCase();
        const projeto = String(req.query.projeto || '').trim();
        const responsavel = String(req.query.responsavel || '').trim();

        if (projeto !== '' && isNaN(Number(projeto))) {
            return res.status(400).json({
                mensagem: 'Projeto inválido.'
            });
        }

        if (responsavel !== '' && isNaN(Number(responsavel))) {
            return res.status(400).json({
                mensagem: 'Responsável inválido.'
            });
        }

        let conexao: any;
        try {
            conexao = await conectarOracle();

            let sql = `
                SELECT
                    d.id,
                    d.titulo,
                    d.descricao,
                    d.tipo,
                    d.prioridade,
                    d.status,
                    d.data_criacao,
                    d.prazo_finalizacao,
                    p.nome AS nome_projeto,
                    u.nome AS nome_responsavel
                FROM demandas d
                LEFT JOIN projetos p ON p.id = d.projeto_id
                LEFT JOIN usuarios u ON u.id = d.responsavel_id
                WHERE 1 = 1
            `;
            const binds: Record<string, any> = {};

            if (status !== '') {
                sql += ` AND LOWER(d.status) = :status`;
                binds.status = status;
            }
            if (prioridade !== '') {
                sql += ` AND LOWER(d.prioridade) = :prioridade`;
                binds.prioridade = prioridade;
            }
            if (tipo !== '') {
                sql += ` AND LOWER(d.tipo) = :tipo`;
                binds.tipo = tipo;
            }
            if (projeto !== '') {
                sql += ` AND d.projeto_id = :projetoId`;
                binds.projetoId = Number(projeto);
            }
            if (responsavel !== '') {
                sql += ` AND d.responsavel_id = :responsavelId`;
                binds.responsavelId = Number(responsavel);
            }
            if (busca !== '') {
                sql += ` AND (LOWER(d.titulo) LIKE :busca OR LOWER(d.descricao) LIKE :busca)`;
                binds.busca = `%${busca}%`;
            }

            sql += ` ORDER BY d.id ASC`;

            const result = await conexao.execute(sql, binds, {
                outFormat: oracledb.OUT_FORMAT_OBJECT
            });

            const resultado = (result.rows || []).map((r: any) => ({
                id: r.ID ?? r.id,
                titulo: r.TITULO ?? r.titulo,
                tipo: r.TIPO ?? r.tipo,
                prioridade: r.PRIORIDADE ?? r.prioridade,
                status: r.STATUS ?? r.status,
                projeto: r.NOME_PROJETO ?? r.nome_projeto ?? null,
                responsavel: r.NOME_RESPONSAVEL ?? r.nome_responsavel ?? null,
                dataCriacao: r.DATA_CRIACAO ?? r.data_criacao,
                prazoFinalizacao: r.PRAZO_FINALIZACAO ?? r.prazo_finalizacao
            }));

            return res.status(200).json(resultado);
        } catch (erro) {
            console.error('Erro ao listar demandas no Oracle:', erro);
            return res.status(500).json({ mensagem: 'Erro ao consultar demandas no banco de dados.' });
        } finally {
            if (conexao) {
                try { await conexao.close(); } catch (_) {}
            }
        }
    });

    // Funcao app.get demandas id feita por Victor Marucci
    app.get('/demandas/:id', async (req: Request, res: Response) => {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                error: 'ID inválido'
            });
        }

        let conexao: any;
        try {
            conexao = await conectarOracle();
            const result = await conexao.execute(
                `SELECT
                    id,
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
                 FROM demandas
                 WHERE id = :id`,
                { id },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );

            if (!result.rows || result.rows.length === 0) {
                return res.status(404).json({ error: 'Demanda não encontrada' });
            }

            const d: any = result.rows[0];
            return res.status(200).json({
                id: d.ID ?? d.id,
                titulo: d.TITULO ?? d.titulo,
                descricao: d.DESCRICAO ?? d.descricao,
                tipo: d.TIPO ?? d.tipo,
                prioridade: d.PRIORIDADE ?? d.prioridade,
                projeto: d.PROJETO_ID ?? d.projeto_id,
                responsavel: d.RESPONSAVEL_ID ?? d.responsavel_id,
                status: d.STATUS ?? d.status,
                dataCriacao: d.DATA_CRIACAO ?? d.data_criacao,
                ultimaAtualizacao: d.ULTIMA_ATUALIZACAO ?? d.ultima_atualizacao,
                prazoFinalizacao: d.PRAZO_FINALIZACAO ?? d.prazo_finalizacao
            });
        } catch (erro) {
            console.error('Erro ao buscar demanda por ID no Oracle:', erro);
            return res.status(500).json({ error: 'Erro ao consultar demanda no banco de dados' });
        } finally {
            if (conexao) {
                try { await conexao.close(); } catch (_) {}
            }
        }
    });

    // Funcao app.get demandas id comentarios feita por Victor Marucci
    app.get('/demandas/:id/comentarios', async (req: Request, res: Response) => {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                error: 'ID inválido'
            });
        }

        let conexao: any;
        try {
            conexao = await conectarOracle();

            const demandaRes = await conexao.execute(
                `SELECT id FROM demandas WHERE id = :id`,
                { id },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );
            if (!demandaRes.rows || demandaRes.rows.length === 0) {
                return res.status(404).json({ error: 'Demanda não encontrada' });
            }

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

            const comentariosComNome = (comRes.rows || []).map((c: any) => ({
                id: c.ID ?? c.id,
                demandaId: c.DEMANDA_ID ?? c.demanda_id,
                usuarioId: c.USUARIO_ID ?? c.usuario_id,
                texto: c.TEXTO ?? c.texto,
                dataCriacao: c.DATA_CRIACAO ?? c.data_criacao,
                nomeUsuario: c.NOME_USUARIO ?? c.nome_usuario ?? 'Usuário desconhecido'
            }));

            return res.status(200).json(comentariosComNome);
        } catch (erro) {
            console.error('Erro ao buscar comentários no Oracle:', erro);
            return res.status(500).json({ error: 'Erro ao consultar comentários no banco de dados' });
        } finally {
            if (conexao) {
                try { await conexao.close(); } catch (_) {}
            }
        }
    });

    // Funcao app.post demandas id comentarios feita por Victor Marucci
    app.post('/demandas/:id/comentarios', async (req: Request, res: Response) => {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                error: 'ID inválido'
            });
        }

        const { usuarioId, texto } = req.body;

        if (typeof texto !== 'string' || texto.trim().length === 0) {
            return res.status(400).json({
                error: 'O comentário não pode ser vazio'
            });
        }

        if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
            return res.status(400).json({
                error: 'ID do usuário inválido'
            });
        }

        let conexao: any;
        try {
            conexao = await conectarOracle();

            const demandaRes = await conexao.execute(
                `SELECT id FROM demandas WHERE id = :id`,
                { id },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );
            if (!demandaRes.rows || demandaRes.rows.length === 0) {
                return res.status(404).json({
                    error: 'Demanda não encontrada'
                });
            }

            const userRes = await conexao.execute(
                `SELECT id FROM usuarios WHERE id = :id`,
                { id: usuarioId },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );
            if (!userRes.rows || userRes.rows.length === 0) {
                return res.status(404).json({
                    error: 'Usuário não encontrado'
                });
            }

            const dataCriacao = new Date().toISOString();
            const textoLimpo = texto.trim();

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

            const novoId = Array.isArray((insertRes.outBinds as any)?.id)
                ? (insertRes.outBinds as any).id[0]
                : (insertRes.outBinds as any)?.id;

            const novoComentario = {
                id: novoId,
                demandaId: id,
                usuarioId,
                texto: textoLimpo,
                dataCriacao
            };

            return res.status(201).json({
                mensagem: 'Comentário cadastrado com sucesso!',
                comentario: novoComentario
            });
        } catch (erro) {
            console.error('Erro ao inserir comentário no Oracle:', erro);
            return res.status(500).json({ error: 'Erro ao cadastrar comentário no banco de dados' });
        } finally {
            if (conexao) {
                try { await conexao.close(); } catch (_) {}
            }
        }
    });
}
