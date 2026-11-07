// Autor: Leonardo Fiorini
import { Express, Request, Response } from 'express';
import { usuarios } from './login';

const projetos = [
    { id: 1, nome: 'Projeto 1' },
    { id: 2, nome: 'Projeto 2' },
    { id: 3, nome: 'Projeto 3' }
];

const demandas: any[] = [];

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

        // 6. Retornar os comentários
        return res.status(200).json(comentariosDaDemanda);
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
