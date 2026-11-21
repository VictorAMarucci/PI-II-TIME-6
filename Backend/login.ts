
// Autor: Lucas da Mata Prado

import { Express, Request, Response } from 'express';
import oracledb from 'oracledb';
import { obterConexao } from './db';

// Configuração das rotas de login e usuários
export function configurarRotasLogin(app: Express) {

    // GET - Listar usuários
    app.get('/usuarios', async (req: Request, res: Response) => {

        let conexao: oracledb.Connection | undefined;

        try {
            conexao = await obterConexao();

            const resultado = await conexao.execute(
                `SELECT id, nome, email, perfil
                 FROM usuarios
                 ORDER BY id`,
                [],
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );

            return res.status(200).json(resultado.rows);

        } catch (erro) {
            console.error('Erro ao consultar usuários:', erro);

            return res.status(500).json({
                mensagem: 'Erro ao consultar usuários.'
            });

        } finally {
            if (conexao) {
                await conexao.close();
            }
        }
    });

    // POST - Realizar login
    app.post('/login', async (req: Request, res: Response) => {

        const { email, senha } = req.body;

        // Validar campos obrigatórios
        if (
            typeof email !== 'string' ||
            typeof senha !== 'string' ||
            !email.trim() ||
            !senha.trim()
        ) {
            return res.status(400).json({
                mensagem: 'E-mail e senha são obrigatórios.'
            });
        }

        let conexao: oracledb.Connection | undefined;

        try {
            conexao = await obterConexao();

            // Procurar usuário no Oracle
            const resultado = await conexao.execute(
                `SELECT id, nome, email, perfil
                 FROM usuarios
                 WHERE email = :email
                 AND senha = :senha`,
                {
                    email: email.trim(),
                    senha: senha
                },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );

            const usuarios = resultado.rows as
                { ID: number; NOME: string; EMAIL: string; PERFIL: string }[];

            const usuario = usuarios?.[0];

            // Verificar credenciais
            if (!usuario) {
                return res.status(401).json({
                    mensagem: 'E-mail ou senha inválidos.'
                });
            }

            // Retornar dados do usuário sem a senha
            return res.status(200).json({
                mensagem: 'Login realizado com sucesso!',
                usuario: {
                    id: usuario.ID,
                    nome: usuario.NOME,
                    email: usuario.EMAIL,
                    perfil: usuario.PERFIL
                }
            });

        } catch (erro) {
            console.error('Erro ao realizar login:', erro);

            return res.status(500).json({
                mensagem: 'Erro interno ao realizar login.'
            });

        } finally {
            if (conexao) {
                await conexao.close();
            }
        }
    });
}
