
// Autor: Lucas da Mata Prado

import { Express, Request, Response } from 'express';
import oracledb from 'oracledb';
import { obterConexao } from './db';
import jwt from 'jsonwebtoken';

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

            const usuarios = resultado.rows as {
                ID: number;
                NOME: string;
                EMAIL: string;
                PERFIL: string;
            }[];

            return res.status(200).json(
                usuarios.map(usuario => ({
                    id: usuario.ID,
                    nome: usuario.NOME,
                    email: usuario.EMAIL,
                    perfil: usuario.PERFIL
                }))
            );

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

            // Verificar se a chave secreta está configurada
            const segredo = process.env.JWT_SECRET;

            if (!segredo) {
                return res.status(500).json({
                    mensagem: 'Chave de autenticação não configurada.'
                });
            }

            // Gerar token JWT
            const token = jwt.sign(
                {
                    id: usuario.ID,
                    perfil: usuario.PERFIL
                },
                segredo,
                {
                    expiresIn: '8h'
                }
            );

            // Retornar dados do usuário e token
            return res.status(200).json({
                mensagem: 'Login realizado com sucesso!',
                token,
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
