// AUTOR: LUCAS DA MATA PRADO

// AUTENTICAÇÃO E CONTROLE DE PERMISSÕES

// Importa os tipos usados nas requisições, respostas e continuidade do fluxo do Express.
import { Request, Response, NextFunction } from 'express';
// Biblioteca responsável por verificar e validar os tokens JWT.
import jwt from 'jsonwebtoken';

// Dados armazenados no token
// Define quais informações do usuário são esperadas dentro do token.
interface DadosToken {
    id: number;
    perfil: string;
}

// Perfis disponíveis no sistema e seus respectivos nomes.
const PERFIS = {
    ADMINISTRADOR: 'Administrador',
    LIDER: 'Líder de Projeto',
    MEMBRO: 'Membro da Equipe'
};

// Verificar se o usuário está autenticado
// Middleware que verifica se a requisição possui um token JWT válido.
export function autenticar(
    req: Request,
    res: Response,
    next: NextFunction
) {
    // Busca o cabeçalho de autorização enviado na requisição.
    const autorizacao = req.headers.authorization;

    // Verifica se o cabeçalho existe e se está no formato Bearer.
    if (!autorizacao || !autorizacao.startsWith('Bearer ')) {
        return res.status(401).json({
            mensagem: 'Token não informado ou inválido.'
        });
    }

    // Busca a chave secreta usada para validar os tokens.
    const segredo = process.env.JWT_SECRET;

    // Impede a validação caso a chave secreta não esteja configurada.
    if (!segredo) {
        return res.status(500).json({
            mensagem: 'Chave de autenticação não configurada.'
        });
    }

    // Separa o token do prefixo Bearer.
    const token = autorizacao.split(' ')[1];

    try {
        // Verifica a assinatura e a validade do token usando a chave secreta.
        const dados = jwt.verify(
            token,
            segredo
        ) as DadosToken;

        // Armazena os dados do usuário na requisição para uso nas próximas etapas.
        (req as any).usuario = dados;

        // Continua o processamento da requisição.
        next();

    } catch (erro) {
        // Retorna erro caso o token seja inválido ou esteja expirado.
        return res.status(401).json({
            mensagem: 'Token inválido ou expirado.'
        });
    }
}

// Verificar se o perfil possui permissão
// Middleware que recebe os perfis autorizados a executar determinada operação.
export function verificarPerfil(...perfisPermitidos: string[]) {

    return (req: Request, res: Response, next: NextFunction) => {

        // Recupera os dados do usuário que foram armazenados pelo middleware de autenticação.
        const usuario = (req as any).usuario as DadosToken;

        // Verifica se existem dados de usuário e se o perfil foi informado.
        if (!usuario || !usuario.perfil) {
            return res.status(403).json({
                mensagem: 'Você não possui permissão para realizar esta operação.'
            });
        }

        // Normaliza o perfil do usuário (tira acentos e deixa minúsculo)
        // Isso permite comparar os nomes sem depender de letras maiúsculas ou acentos.
        const perfilUsuario = usuario.perfil
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();

        // Normaliza os perfis permitidos da mesma forma
        // Aplica o mesmo tratamento em todos os perfis recebidos como parâmetro.
        const permitidosNormalizados = perfisPermitidos.map(p => 
            p.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
        );

        // Verifica se o perfil do usuário está entre os perfis autorizados.
        if (!permitidosNormalizados.includes(perfilUsuario)) {
            return res.status(403).json({
                mensagem: 'Você não possui permissão para realizar esta operação.'
            });
        }

        // Permite que a requisição continue quando o perfil está autorizado.
        next();
    };
}

// Verificar se o usuário está vinculado ao projeto
// Consulta o banco para confirmar se o usuário faz parte do projeto informado.
export async function verificarVinculoProjeto(
    usuarioId: number,
    projetoId: number,
    conexao: any
) {
    // Busca um vínculo que corresponda ao usuário e ao projeto recebidos.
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

    // Retorna true se encontrou pelo menos um vínculo e false caso contrário.
    return resultado.rows !== undefined && resultado.rows.length > 0;
}