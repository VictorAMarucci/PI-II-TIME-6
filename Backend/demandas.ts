// Autor: Leonardo Fiorini
import { Express, Request, Response } from 'express';
import { usuarios } from './login';

const projetos = [
    { id: 1, nome: 'Projeto 1' },
    { id: 2, nome: 'Projeto 2' },
    { id: 3, nome: 'Projeto 3' }
];

const demandas: any[] = [
    {
        id: 1,
        titulo: 'Corrigir falha no login',
        descricao: 'Sistema permite acesso com senha incorreta.',
        tipo: 'Defeito',
        prioridade: 'Crítica',
        projeto: 1,
        responsavel: 1,
        status: 'aberta',
        dataCriacao: '2026-11-01T10:00:00.000Z',
        ultimaAtualizacao: '2026-11-01T10:00:00.000Z',
        prazoFinalizacao: '2026-11-09'
    },
    {
        id: 2,
        titulo: 'Implementar recuperação de senha',
        descricao: 'Adicionar funcionalidade para recuperar senha.',
        tipo: 'Tarefa',
        prioridade: 'Alta',
        projeto: 1,
        responsavel: 2,
        status: 'andamento',
        dataCriacao: '2026-11-02T10:00:00.000Z',
        ultimaAtualizacao: '2026-11-03T10:00:00.000Z',
        prazoFinalizacao: '2026-11-10'
    },
    {
        id: 3,
        titulo: 'Melhorar desempenho da listagem',
        descricao: 'Otimizar carregamento das demandas.',
        tipo: 'Melhoria',
        prioridade: 'Média',
        projeto: 2,
        responsavel: 3,
        status: 'revisao',
        dataCriacao: '2026-11-02T11:00:00.000Z',
        ultimaAtualizacao: '2026-11-05T11:00:00.000Z',
        prazoFinalizacao: '2026-11-12'
    },
    {
        id: 4,
        titulo: 'Documentar rotas de usuários',
        descricao: 'Criar documentação das rotas da API.',
        tipo: 'Documentação',
        prioridade: 'Baixa',
        projeto: 3,
        responsavel: null,
        status: 'aberta',
        dataCriacao: '2026-11-03T09:00:00.000Z',
        ultimaAtualizacao: '2026-11-03T09:00:00.000Z',
        prazoFinalizacao: '2026-11-20'
    },
    {
        id: 5,
        titulo: 'Corrigir erro ao salvar comentários',
        descricao: 'Comentários não são registrados corretamente.',
        tipo: 'Defeito',
        prioridade: 'Crítica',
        projeto: 2,
        responsavel: 2,
        status: 'andamento',
        dataCriacao: '2026-11-03T12:00:00.000Z',
        ultimaAtualizacao: '2026-11-04T12:00:00.000Z',
        prazoFinalizacao: '2026-11-08'
    },
    {
        id: 6,
        titulo: 'Criar tela de relatórios',
        descricao: 'Desenvolver tela para visualizar relatórios.',
        tipo: 'Tarefa',
        prioridade: 'Média',
        projeto: 3,
        responsavel: 1,
        status: 'concluida',
        dataCriacao: '2026-10-25T10:00:00.000Z',
        ultimaAtualizacao: '2026-11-02T10:00:00.000Z',
        prazoFinalizacao: '2026-11-05'
    },
    {
        id: 7,
        titulo: 'Adicionar filtro por responsável',
        descricao: 'Permitir filtrar demandas pelo responsável.',
        tipo: 'Melhoria',
        prioridade: 'Alta',
        projeto: 1,
        responsavel: 3,
        status: 'revisao',
        dataCriacao: '2026-11-04T08:00:00.000Z',
        ultimaAtualizacao: '2026-11-06T08:00:00.000Z',
        prazoFinalizacao: '2026-11-11'
    },
    {
        id: 8,
        titulo: 'Atualizar documentação do projeto',
        descricao: 'Revisar instruções de instalação e utilização.',
        tipo: 'Documentação',
        prioridade: 'Baixa',
        projeto: 2,
        responsavel: 1,
        status: 'cancelada',
        dataCriacao: '2026-10-28T14:00:00.000Z',
        ultimaAtualizacao: '2026-11-01T14:00:00.000Z',
        prazoFinalizacao: '2026-11-15'
    },
    {
        id: 9,
        titulo: 'Corrigir validação de cadastro',
        descricao: 'Impedir cadastro com informações inválidas.',
        tipo: 'Defeito',
        prioridade: 'Alta',
        projeto: 3,
        responsavel: null,
        status: 'aberta',
        dataCriacao: '2026-11-05T09:00:00.000Z',
        ultimaAtualizacao: '2026-11-05T09:00:00.000Z',
        prazoFinalizacao: '2026-11-07'
    },
    {
        id: 10,
        titulo: 'Implementar notificações de demandas',
        descricao: 'Enviar notificações sobre alterações de status.',
        tipo: 'Tarefa',
        prioridade: 'Média',
        projeto: 2,
        responsavel: 2,
        status: 'andamento',
        dataCriacao: '2026-11-06T10:00:00.000Z',
        ultimaAtualizacao: '2026-11-06T10:00:00.000Z',
        prazoFinalizacao: '2026-11-18'
    }
];

// Preparar o array de comentarios - Victor Marucci
const comentarios: any[] = [];

export function configurarRotasDemandas(app: Express) {
    app.get('/projetos', (req: Request, res: Response) => {
        return res.status(200).json(projetos);
    });

    app.post('/demandas', (req: Request, res: Response) => {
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

        if (
            tipo !== 'Tarefa' &&
            tipo !== 'Defeito' &&
            tipo !== 'Melhoria' &&
            tipo !== 'Documentação'
        ) {
            return res.status(400).json({
                mensagem: 'Tipo de demanda inválido.'
            });
        }

        if (
            prioridade !== 'Crítica' &&
            prioridade !== 'Alta' &&
            prioridade !== 'Média' &&
            prioridade !== 'Baixa'
        ) {
            return res.status(400).json({
                mensagem: 'Prioridade inválida.'
            });
        }

        const projetoId = Number(projeto);
        const projetoEncontrado = projetos.find(p => p.id === projetoId);

        if (!projetoEncontrado) {
            return res.status(400).json({
                mensagem: 'Projeto não encontrado.'
            });
        }

        let responsavelId: number | null = null;

        if (responsavel !== undefined && responsavel !== null && responsavel !== '') {
            responsavelId = Number(responsavel);
            const usuarioEncontrado = usuarios.find(u => u.id === responsavelId);

            if (!usuarioEncontrado) {
                return res.status(400).json({
                    mensagem: 'Responsável não encontrado.'
                });
            }
        }

        let prazo = null;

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
        const dataAtual = new Date().toISOString();
      
        const novaDemanda = {
            id: demandas.length + 1,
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
        demandas.push(novaDemanda);
        return res.status(201).json({
            mensagem: 'Demanda cadastrada com sucesso!',
            demanda: novaDemanda
        });
    });

    
    // Autor: Lucas da mata Prado
    // Editar uma demanda existente
    app.put('/demandas/:id', (req: Request, res: Response) => {

        const id = Number(req.params.id);

        // Validar ID
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                mensagem: 'ID inválido.'
            });
        }

        // Procurar demanda
        const demandaEncontrada = demandas.find(d => d.id === id);

        if (!demandaEncontrada) {
            return res.status(404).json({
                mensagem: 'Demanda não encontrada.'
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

        // Validar campos obrigatórios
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

        // Validar tipo
        if (
            !['Tarefa', 'Defeito', 'Melhoria', 'Documentação'].includes(tipo)
        ) {
            return res.status(400).json({
                mensagem: 'Tipo de demanda inválido.'
            });
        }

        // Validar prioridade
        if (
            !['Crítica', 'Alta', 'Média', 'Baixa'].includes(prioridade)
        ) {
            return res.status(400).json({
                mensagem: 'Prioridade inválida.'
            });
        }

        // Validar projeto
        const projetoId = Number(projeto);
        const projetoEncontrado = projetos.find(p => p.id === projetoId);

        if (!projetoEncontrado) {
            return res.status(400).json({
                mensagem: 'Projeto não encontrado.'
            });
        }

        // Validar responsável
        let responsavelId: number | null = null;

        if (responsavel !== undefined && responsavel !== null && responsavel !== '') {
            responsavelId = Number(responsavel);

            const usuarioEncontrado = usuarios.find(
                u => u.id === responsavelId
            );

            if (!Number.isInteger(responsavelId) || !usuarioEncontrado) {
                return res.status(400).json({
                    mensagem: 'Responsável não encontrado.'
                });
            }
        }

        // Validar prazo
        let prazo = null;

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

        // Atualizar os dados da demanda
        demandaEncontrada.titulo = titulo.trim();
        demandaEncontrada.descricao = descricao.trim();
        demandaEncontrada.tipo = tipo;
        demandaEncontrada.prioridade = prioridade;
        demandaEncontrada.projeto = projetoId;
        demandaEncontrada.responsavel = responsavelId;
        demandaEncontrada.prazoFinalizacao = prazo;
        demandaEncontrada.status = status.trim();
        demandaEncontrada.ultimaAtualizacao = new Date().toISOString();

        return res.status(200).json({
            mensagem: 'Demanda atualizada com sucesso!',
            demanda: demandaEncontrada
        });
    });


    // app.get demandas (listagem com filtros e busca) AUTOR:Eduardo Monteiro de Castro da Fonseca
   
    app.get('/demandas', (req: Request, res: Response) => {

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

       
        const resultado: any[] = [];

        for (let i = 0; i < demandas.length; i++) {

            const d = demandas[i];
            let passa = true;

            if (status !== '' && d.status.toLowerCase() !== status) {
                passa = false;
            }

            if (prioridade !== '' && d.prioridade.toLowerCase() !== prioridade) {
                passa = false;
            }

            if (tipo !== '' && d.tipo.toLowerCase() !== tipo) {
                passa = false;
            }

            if (projeto !== '' && d.projeto !== Number(projeto)) {
                passa = false;
            }

            if (responsavel !== '' && d.responsavel !== Number(responsavel)) {
                passa = false;
            }

            if (busca !== '') {
                const noTitulo = d.titulo.toLowerCase().includes(busca);
                const naDescricao = d.descricao.toLowerCase().includes(busca);

                if (!noTitulo && !naDescricao) {
                    passa = false;
                }
            }

            if (passa) {

                const projetoEncontrado = projetos.find(p => p.id === d.projeto);
                const usuarioEncontrado = usuarios.find(u => u.id === d.responsavel);

                let nomeProjeto: string | null = null;
                if (projetoEncontrado) {
                    nomeProjeto = projetoEncontrado.nome;
                }

                let nomeResponsavel: string | null = null;
                if (usuarioEncontrado) {
                    nomeResponsavel = usuarioEncontrado.nome;
                }

                resultado.push({
                    id: d.id,
                    titulo: d.titulo,
                    tipo: d.tipo,
                    prioridade: d.prioridade,
                    status: d.status,
                    projeto: nomeProjeto,
                    responsavel: nomeResponsavel,
                    dataCriacao: d.dataCriacao,
                    prazoFinalizacao: d.prazoFinalizacao
                });
            }
        }

        return res.status(200).json(resultado);
    });

    //Funcao app.get demandas id feita por Victor Marucci
    app.get('/demandas/:id', (req: Request, res: Response) => {

    // 1. Receber o ID e converter para número
    const id = Number(req.params.id);   

    // 2. Verificar se o ID é um número válido
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            error: "ID inválido"
        });
    }
    // 3. Procurar a demanda no array
    const demandaEncontrada = demandas.find(d => d.id === id);

    // 4. Verificar se não encontrou - Se não encontrou, retornar HTTP 404
    if(!demandaEncontrada) {
        return res.status(404).json({ error: "Demanda não encontrada" });
    }

    // 5. Se encontrou, retornar HTTP 200 com a demanda
    return res.status(200).json(demandaEncontrada);
    });

    //Funcao app.get demandas id comentarios feita por Victor Marucci
    app.get('/demandas/:id/comentarios', (req: Request, res: Response) => {
        // 1. Receber o ID e converter para número
        const id = Number(req.params.id);

        // 2. Verificar se o ID é um número válido
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                error: "ID inválido"
            });
        }

        // 3. Procurar a demanda no array
        const demandaEncontrada = demandas.find(d => d.id === id);

        // 4. Verificar se não encontrou - Se não encontrou, retornar HTTP 404
        if(!demandaEncontrada) {
            return res.status(404).json({ error: "Demanda não encontrada" });
        }
        // 5. Buscar os comentários da demanda
        const comentariosDaDemanda = comentarios.filter(
            c => c.demandaId === id
        );

        // 6. Buscar o nome dos usuários de cada comentário
        const comentariosComNome = comentariosDaDemanda.map(comentario => {

            const usuarioEncontrado = usuarios.find(
                u => u.id === comentario.usuarioId
            );

            return {
                ...comentario,
                nomeUsuario: usuarioEncontrado
                    ? usuarioEncontrado.nome
                    : "Usuário desconhecido"
            };
        });

        // 7. Retornar os comentários com o nome dos usuários
        return res.status(200).json(comentariosComNome);
    });

    // Funcao app.post demandas id comentarios feita por Victor Marucci
    app.post('/demandas/:id/comentarios', (req: Request, res: Response) => {

        // 1. Receber o ID da demanda e converter para número
        const id = Number(req.params.id);

        // 2. Verificar se o ID é um inteiro positivo
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                error: "ID inválido"
            });
        }

        // 3. Procurar a demanda no array
        const demandaEncontrada = demandas.find(d => d.id === id);

        // 4. Verificar se a demanda existe
        if (!demandaEncontrada) {
            return res.status(404).json({
                error: "Demanda não encontrada"
            });
        }

        // 5. Receber os dados enviados pelo frontend
        const { usuarioId, texto } = req.body;

        // 6. Verificar se o comentário foi preenchido corretamente
        if (typeof texto !== 'string' || texto.trim().length === 0) {
            return res.status(400).json({
                error: "O comentário não pode ser vazio"
            });
        }

        // 7. Verificar se o ID do usuário é um inteiro positivo
        if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
            return res.status(400).json({
                error: "ID do usuário inválido"
            });
        }

        // 8. Procurar o usuário responsável pelo comentário
        const usuarioEncontrado = usuarios.find(u => u.id === usuarioId);

        // 9. Verificar se o usuário existe
        if (!usuarioEncontrado) {
            return res.status(404).json({
                error: "Usuário não encontrado"
            });
        }

        // 10. Criar o objeto do novo comentário
        const novoComentario = {
            id: comentarios.length + 1,
            demandaId: id,
            usuarioId: usuarioId,
            texto: texto.trim(),
            dataCriacao: new Date().toISOString()
        };

        // 11. Adicionar o comentário ao array
        comentarios.push(novoComentario);

        // 12. Retornar confirmação e o comentário cadastrado
        return res.status(201).json({
            mensagem: "Comentário cadastrado com sucesso!",
            comentario: novoComentario
        });
    });
    
}
