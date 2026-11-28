//AUTOR: LUCAS DA MATA PRADO

// AUTENTICAÇÃO E CONTROLE DE PERMISSÕES

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Dados armazenados no token
interface DadosToken {
    id: number;
    perfil: string;
}

const PERFIS = {
    ADMINISTRADOR: 'Administrador',
    LIDER: 'Líder de Projeto',
    MEMBRO: 'Membro da Equipe'
};

// Verificar se o usuário está autenticado
export function autenticar(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const autorizacao = req.headers.authorization;

    if (!autorizacao || !autorizacao.startsWith('Bearer ')) {
        return res.status(401).json({
            mensagem: 'Token não informado ou inválido.'
        });
    }

    const segredo = process.env.JWT_SECRET;

    if (!segredo) {
        return res.status(500).json({
            mensagem: 'Chave de autenticação não configurada.'
        });
    }

    const token = autorizacao.split(' ')[1];

    try {
        const dados = jwt.verify(
            token,
            segredo
        ) as DadosToken;

        (req as any).usuario = dados;

        next();

    } catch (erro) {
        return res.status(401).json({
            mensagem: 'Token inválido ou expirado.'
        });
    }
}

// Verificar se o perfil possui permissão
export function verificarPerfil(...perfisPermitidos: string[]) {

    return (req: Request, res: Response, next: NextFunction) => {

        const usuario = (req as any).usuario as DadosToken;

        if (!usuario || !usuario.perfil) {
            return res.status(403).json({
                mensagem: 'Você não possui permissão para realizar esta operação.'
            });
        }

        // Normaliza o perfil do usuário (tira acentos e deixa minúsculo)
        const perfilUsuario = usuario.perfil
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();

        // Normaliza os perfis permitidos da mesma forma
        const permitidosNormalizados = perfisPermitidos.map(p => 
            p.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
        );

        if (!permitidosNormalizados.includes(perfilUsuario)) {
            return res.status(403).json({
                mensagem: 'Você não possui permissão para realizar esta operação.'
            });
        }

        next();
    };
}

// Verificar se o usuário está vinculado ao projeto
export async function verificarVinculoProjeto(
    usuarioId: number,
    projetoId: number,
    conexao: any
) {
    const resultado = await conexao.execute(
        `SELECT projeto_id
         FROM membros_projeto
         WHERE usuario_id = :usuarioId
         AND projeto_id = :projetoId`,
        {
            usuarioId,
            projetoId
        }
    );

    return resultado.rows !== undefined && resultado.rows.length > 0;
}
