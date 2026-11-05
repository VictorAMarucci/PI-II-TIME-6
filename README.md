# PI_2
# Integrantes
- Eduardo Monteiro da Fonseca
- Gustavo Martins Missawa
- Leonardo Fiorini
- Lucas da Mata Prado
- Victor de Almeida Marucci
# Informações Acadêmicas
- Curso: Engenharia de Software
- Componente Curricular: Projeto Integrador 2
- Semestre/Ano: 2º semestre de 2026
- Professora Orientadora: Renata Arantes
# Sobre o Projeto 
- O PI_2 consiste no desenvolvimento de um Sistema de Acompanhamento de Demandas de Desenvolvimento, com o objetivo de auxiliar no gerenciamento e acompanhamento das demandas de um projeto.
# Tecnologias Utilizadas
# Linguagens
- HTML
- CSS
- JavaScript
- TypeScript
- SQL
# Tecnologias e Ferramentas
- Node.js
- Express
- npm
# Banco de Dados
- Oracle Database
# Requisitos do Ambiente
- Node.js instalado
- npm instalado
- Oracle Database instalado ou acessível por meio de uma instância configurada.
- Credenciais e configurações de conexão com o banco de dados.
# Instalação
- Clone o repositório:
- git clone https://github.com/VictorAMarucci/PI-II-TIME-6.git
- Acesse a pasta do backend em um terminal:
- cd PI-II-TIME-6/Backend
- Instale as dependências:
- npm install
# Execução do Servidor
- Compile os arquivos TypeScript:
- npm run build
- Inicie o Servidor:
- npm start
- O servidor será iniciado na porta 3000.
- A API poderá ser acessada pelo endereço:
- http://localhost:3000
- Observação: sempre que algum arquivo TypeScript for modificado, execute novamente npm run build antes de npm start.
# Rotas da API
# GET /usuarios
- Retorna a lista de usuários cadastrados, sem expor suas senhas.
- Exemplo:
- http://localhost:3000/usuarios
# POST /login
- Realiza a autenticação do usuário por meio de e-mail e senha.
- Exemplo de corpo da requisição:
- {
  "email": "lucas@email.com",
  "senha": "12345678"
  }
# GET /dashboard
- Retorna indicadores gerais das demandas, incluindo:
- Total de Demandas
- Quantidade por status
- Quantidade por prioridade
- Quantidade por tipo
- Demandas críticas em aberto
- Demandas próximas do prazo
- Exemplo:
- http://localhost:3000/dashboard
# Teste da API
- Thunder Client.
- Postman.
- Navegador (para rotas GET).
