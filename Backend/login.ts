//Autor: LUCAS DA MATA PRADO

import { Express, Request, Response } from 'express';

// Lista temporária de usuários
export const usuarios = [
    {
        id: 1,
        nome: 'Lucas',
        email: 'lucas@email.com',
        perfil: 'Administrador',
        senha: '12345678'
    },
    {
        id: 2,
        nome: 'Eduardo',
        email: 'eduardo@email.com',
        perfil: 'Membro',
        senha: '87654321'
    },
    {
        id: 3,
        nome: 'Gustavo',
        email: 'gustavo@email.com',
        perfil: 'Líder de Projeto',
        senha: '123456789'
    }
];

// GET - Listar usuários
export function configurarRotasLogin(app: Express) {

    app.get('/usuarios', (req: Request, res: Response) => {

        const usuariosSemSenha = usuarios.map(usuario => ({
            id: usuario.id,
            nome: usuario.nome,
            email: usuario.email,
            perfil: usuario.perfil
        }));

        return res.status(200).json(usuariosSemSenha);
    });

    // POST - Realizar login
    app.post('/login', (req: Request, res: Response) => {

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

        // Procurar usuário cadastrado
        const usuario = usuarios.find(usuario =>
            usuario.email === email && usuario.senha === senha
        );

        // Verificar credenciais
        if (!usuario) {
            return res.status(401).json({
                mensagem: 'E-mail ou senha inválidos.'
            });
        }

        // Retornar dados sem a senha
        return res.status(200).json({
            mensagem: 'Login realizado com sucesso!',
            usuario: {
                id: usuario.id,
                nome: usuario.nome,
                email: usuario.email,
                perfil: usuario.perfil
            }
        });

    });

}
