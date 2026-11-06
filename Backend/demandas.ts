// Autor: Leonardo Fiorini
import { Express, Request, Response } from 'express';
import { usuarios } from './login';

const projetos = [
    { id: 1, nome: 'Projeto 1' },
    { id: 2, nome: 'Projeto 2' },
    { id: 3, nome: 'Projeto 3' }
];

const demandas: any[] = [];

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
}
