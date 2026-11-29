
// Autor: Lucas da Mata Prado

// Importação dos tipos utilizados pelo Express para configurar as rotas e trabalhar com requisições e respostas
import { Express, Request, Response } from 'express';

// Importação do OracleDB para realizar a conexão e executar comandos SQL
import oracledb from 'oracledb';

// Importação da função responsável por obter uma conexão com o banco de dados
import { obterConexao } from './db';

// Importação do JWT para gerar tokens de autenticação
import jwt from 'jsonwebtoken';

// Configuração das rotas de login e usuários
export function configurarRotasLogin(app: Express) {

    // GET - Listar usuários
    // Rota responsável por consultar e retornar os usuários cadastrados no banco
    app.get('/usuarios', async (req: Request, res: Response) => {

        // Variável que armazenará a conexão com o Oracle
        let conexao: oracledb.Connection | undefined;

        try {
            // Obtém uma conexão com o banco de dados
            conexao = await obterConexao();

            // Executa uma consulta para buscar os dados dos usuários
            const resultado = await conexao.execute(
                `SELECT id, nome, email, perfil
                 FROM usuarios
                 ORDER BY id`,
                [],
                // Define que o resultado da consulta será retornado como objetos
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );

            // Armazena os registros retornados pelo banco no formato esperado
            const usuarios = resultado.rows as {
                ID: number;
                NOME: string;
                EMAIL: string;
                PERFIL: string;
            }[];

            // Retorna a lista de usuários com os nomes das propriedades padronizados
            return res.status(200).json(
                usuarios.map(usuario => ({
                    id: usuario.ID,
                    nome: usuario.NOME,
                    email: usuario.EMAIL,
                    perfil: usuario.PERFIL
                }))
            );

        } catch (erro) {
            // Exibe o erro no console caso ocorra algum problema na consulta
            console.error('Erro ao consultar usuários:', erro);

            // Retorna o código 500 indicando um erro interno no servidor
            return res.status(500).json({
                mensagem: 'Erro ao consultar usuários.'
            });

        } finally {
            // Fecha a conexão com o banco após finalizar a operação
            if (conexao) {
                await conexao.close();
            }
        }
    });

    // POST - Realizar login
    // Rota responsável por verificar as credenciais e autenticar o usuário
    app.post('/login', async (req: Request, res: Response) => {

        // Recupera o e-mail e a senha enviados pelo formulário
        const { email, senha } = req.body;

        // Validar campos obrigatórios
        // Verifica se os campos são textos válidos e se não estão vazios
        if (
            typeof email !== 'string' ||
            typeof senha !== 'string' ||
            !email.trim() ||
            !senha.trim()
        ) {
            // Retorna o código 400 caso os dados enviados sejam inválidos
            return res.status(400).json({
                mensagem: 'E-mail e senha são obrigatórios.'
            });
        }

        // Variável que armazenará a conexão com o Oracle
        let conexao: oracledb.Connection | undefined;

        try {
            // Obtém uma conexão com o banco de dados
            conexao = await obterConexao();

            // Procurar usuário no Oracle
            // Consulta o banco para encontrar um usuário com o e-mail e a senha informados
            const resultado = await conexao.execute(
                `SELECT id, nome, email, perfil
                 FROM usuarios
                 WHERE email = :email
                 AND senha = :senha`,
                {
                    // Os valores são enviados separadamente para substituir os parâmetros da consulta
                    email: email.trim(),
                    senha: senha
                },
                // Define que o resultado da consulta será retornado como objetos
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );

            // Armazena os usuários encontrados no formato esperado
            const usuarios = resultado.rows as
                { ID: number; NOME: string; EMAIL: string; PERFIL: string }[];

            // Recupera o primeiro usuário encontrado na consulta
            const usuario = usuarios?.[0];

            // Verificar credenciais
            // Caso nenhum usuário seja encontrado, significa que os dados informados estão incorretos
            if (!usuario) {
                return res.status(401).json({
                    mensagem: 'E-mail ou senha inválidos.'
                });
            }

            // Verificar se a chave secreta está configurada
            // A chave é utilizada para assinar e validar os tokens JWT
            const segredo = process.env.JWT_SECRET;

            if (!segredo) {
                // Retorna erro caso a chave de autenticação não esteja configurada
                return res.status(500).json({
                    mensagem: 'Chave de autenticação não configurada.'
                });
            }

            // Gerar token JWT
            // Cria um token contendo o ID e o perfil do usuário autenticado
            const token = jwt.sign(
                {
                    id: usuario.ID,
                    perfil: usuario.PERFIL
                },
                segredo,
                {
                    // Define que o token terá validade de 8 horas
                    expiresIn: '8h'
                }
            );

            // Retornar dados do usuário e token
            // Envia a confirmação do login junto com o token e os dados do usuário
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
            // Exibe o erro no console caso ocorra algum problema durante o login
            console.error('Erro ao realizar login:', erro);

            // Retorna o código 500 indicando um erro interno no servidor
            return res.status(500).json({
                mensagem: 'Erro interno ao realizar login.'
            });

        } finally {
            // Fecha a conexão com o banco após finalizar a operação
            if (conexao) {
                await conexao.close();
            }
        }
    });
}
