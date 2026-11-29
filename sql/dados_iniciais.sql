
-- AUTORES: LUCAS DA MATA PRADO e VICTOR DE ALMEIDA MARUCCI
-- Carga inicial de dados para testes do sistema.

--------------------------------------------------
-- 1. CADASTRO DOS USUÁRIOS
--------------------------------------------------

INSERT INTO usuarios (nome, email, perfil, senha)
VALUES ('Administrador Teste', 'admin@teste.com', 'Administrador', 'Admin123');

INSERT INTO usuarios (nome, email, perfil, senha)
VALUES ('Lider Teste', 'lider@teste.com', 'Líder de Projeto', 'Lider123');

INSERT INTO usuarios (nome, email, perfil, senha)
VALUES ('Membro Teste', 'membro@teste.com', 'Membro da Equipe', 'Membro123');

--------------------------------------------------
-- 2. CADASTRO DO PROJETO
--------------------------------------------------

INSERT INTO projetos (nome, descricao)
VALUES (
    'Projeto de Testes PI-II',
    'Projeto utilizado para testar as funcionalidades do sistema.'
);

--------------------------------------------------
-- 3. VINCULAÇÃO DOS USUÁRIOS AO PROJETO
--------------------------------------------------

INSERT INTO membros_projeto (projeto_id, usuario_id)
VALUES (
    (SELECT id FROM projetos WHERE nome = 'Projeto de Testes PI-II'),
    (SELECT id FROM usuarios WHERE email = 'lider@teste.com')
);

INSERT INTO membros_projeto (projeto_id, usuario_id)
VALUES (
    (SELECT id FROM projetos WHERE nome = 'Projeto de Testes PI-II'),
    (SELECT id FROM usuarios WHERE email = 'membro@teste.com')
);

COMMIT;
