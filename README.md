# PI_2
## Integrantes
- Eduardo Monteiro da Fonseca
- Gustavo Martins Missawa
- Leonardo Fiorini
- Lucas da Mata Prado
- Victor de Almeida Marucci
## Informações Acadêmicas
- Curso: Engenharia de Software
- Componente Curricular: Projeto Integrador 2
- Semestre/Ano: 2º semestre de 2026
- Professora Orientadora: Renata Arantes
## Sobre o Projeto 
- O PI_2 consiste no desenvolvimento de um Sistema de Acompanhamento de Demandas de Desenvolvimento, com o objetivo de auxiliar no gerenciamento e acompanhamento das demandas de um projeto.
## Tecnologias Utilizadas
### Linguagens
- HTML
- CSS
- JavaScript
- TypeScript
- SQL
### Tecnologias e Ferramentas
- Node.js
- Express
- npm
### Banco de Dados
- Oracle Database
## Requisitos do Ambiente
- Node.js instalado
- npm instalado
- Oracle Database instalado ou acessível por meio de uma instância configurada.
- Credenciais e configurações de conexão com o banco de dados.
## Instalação
- Clone o repositório:
- git clone https://github.com/VictorAMarucci/PI-II-TIME-6.git
- Acesse a pasta do backend em um terminal:
- cd PI-II-TIME-6/Backend
- Instale as dependências:
- npm install
## Configuração Oracle Database
- Para conectar a API ao Oracle Database, é necessário configurar as variáveis de ambiente utilizadas pelo backend.
### Arquivo .env
- Na pasta Backend, crie um arquivo chamado .env e configure as seguintes variáveis:

- DB_USER=seu_usuario
- DB_PASSWORD=sua_senha
- DB_CONNECT_STRING=localhost:1521/seu_service_name
- DB_USER: usuário utilizado para acessar o Oracle.
- DB_PASSWORD: senha do usuário do banco.
- DB_CONNECT_STRING: endereço de conexão com o Oracle, composto pelo host, porta e nome do serviço.
- JWT_SECRET= chave secreta utilizada para assinar e validar os tokens de autenticação da API.
- Para gerar uma chave aleatória, execute o seguinte comando no terminal, dentro da pasta Backend:
- node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
- Copie o valor gerado e coloque no arquivo .env:
- JWT_SECRET=cole_aqui_a_chave_gerada
- Importante: cada ambiente deve possuir sua própria chave secreta. Não compartilhe essa chave nem a envie para o GitHub.
## Criação das tabelas
- O projeto possui o arquivo estruturas.sql, responsável pela criação das tabelas do banco de dados
- Para executar o script:
- Abra o SQL Developer.
- Conecte-se ao usuário/schema que será utilizado pela aplicação.
- Abra o arquivo estruturas.sql.
- Execute os comandos SQL.
- Verifique se as seis tabelas foram criadas corretamente.
- As tabelas são:
- USUARIOS
- PROJETOS
- DEMANDAS
- COMENTARIOS
- HISTORICO_DEMANDAS
- MEMBROS_PROJETO
### Carga inicial de dados (Seed)
- Após criar as tabelas, execute o arquivo dados_iniciais.sql no SQL Developer.
- Esse arquivo realiza o cadastro de três usuários de teste, um projeto e os vínculos entre o Líder de Projeto e o Membro da Equipe.
- As demandas e os comentários não são inseridos inicialmente, pois podem ser cadastrados durante a utilização do sistema, conforme as permissões de cada perfil.
- Execute o arquivo somente uma vez em um banco de testes vazio.
### Credenciais de acesso para testes
- Após executar o `dados_iniciais.sql`, utilize os usuários abaixo para testar os diferentes perfis de acesso do sistema:
| Perfil | E-mail | Senha |
| :--- | :--- | :--- |
| **Administrador** | `admin@teste.com` | `Admin123` |
| **Líder de Projeto** | `lider@teste.com` | `Lider123` |
| **Membro da Equipe** | `membro@teste.com` | `Membro123` |

## Execução do Servidor
- Compile os arquivos TypeScript:
- npm run build
- Inicie o Servidor:
- npm start
- O servidor será iniciado na porta 3000.
- A API poderá ser acessada pelo endereço:
- http://localhost:3000
- Observação: sempre que algum arquivo TypeScript for modificado, execute novamente npm run build antes de npm start.
- A conexão com o Oracle é inicializada automaticamente durante a inicialização do servidor. Caso as configurações do .env estejam incorretas ou o banco não esteja acessível, o servidor apresentará um erro de inicialização.
## Execução do Frontend
- Abra a pasta do projeto no Visual Studio Code.
- Certifique-se de que a extensão Live Server esteja instalada.
- Localize o arquivo HTML inicial do sistema.
- Clique com o botão direito no arquivo e selecione "Open with Live Server".
- O frontend será aberto no navegador.
- Certifique-se de que o backend esteja em execução na porta 3000 e que o banco de dados Oracle esteja acessível.
- Observação: o frontend realiza requisições à API disponibilizada pelo backend em http://localhost:3000.
## Rotas da API
- A API disponibiliza rotas para autenticação, gerenciamento de usuários, projetos, demandas e comentários.
### 1. Usuários e autenticação
## GET /usuarios
- Retorna a lista de usuários cadastrados, sem expor suas senhas.
- Exemplo:
- http://localhost:3000/usuarios
## POST /login
- Realiza a autenticação do usuário por meio de e-mail e senha.
- Exemplo de corpo da requisição:
- {
  "email": "lucas@email.com",
  "senha": "12345678"
  }
### 2. Projetos
## GET /projetos
- Retorna a lista de projetos cadastrados
- Exemplo:  http://localhost:3000/projetos
### 3. Demandas
## GET /demandas
- Retorna a lista de demandas cadastradas
- Permite realizar buscas e aplicar filtros
- Filtros disponíveis:
-  busca, status, prioridade, tipo, projeto e responsavel.
- Exemplos:
- GET /demandas?prioridade=Crítica
- GET /demandas?status=revisao
- GET /demandas?busca=login
- GET /demandas?responsavel=3
## GET /demandas/:id
- Retorna os detalhes de uma demanda específica
- Exemplo: GET /demandas/1
## POST /demandas
- Cadastra uma nova demanda
- Recebe informações como título, descrição, tipo, prioridade, projeto, responsável e prazo de finalização.
- O status inicial é definido automaticamente como Aberta.
- O prazo de finalização é validado por meio de uma consulta a uma API externa de feriados nacionais, impedindo o cadastro de demandas com prazo em feriados nacionais.
## PUT /demandas/:id
- Atualiza as informações de uma demanda existente.
- Permite alterar os dados da demanda, como título, descrição, tipo, prioridade, projeto, responsável e prazo de finalização.
- Também é responsável pela alteração do status e pelo cancelamento da demanda, conforme as permissões de cada perfil.
- Para o perfil Membro da Equipe, são permitidas somente as transições:
-- Aberta → Em andamento.
-- Em andamento → Em revisão.
- Administradores e Líderes de Projeto possuem permissões adicionais de edição e alteração de status, respeitando as regras de transição implementadas.
- Na alteração do prazo de finalização, o sistema também consulta uma API externa de feriados nacionais para validar a data informada.
## Histórico de alterações
## GET /demandas/:id/historico
- Retorna o histórico de alterações de uma demanda específica.
- Apresenta informações como o usuário responsável pela alteração, o campo modificado, o valor anterior, o novo valor e a data da alteração.
- O acesso é permitido aos perfis Administrador, Líder de Projeto e Membro da Equipe, respeitando as permissões de acesso à demanda.
- Exemplo: GET /demandas/1/historico
- As alterações realizadas nas demandas são registradas na tabela HISTORICO_DEMANDAS.
- São armazenadas informações como a demanda alterada, o usuário responsável pela alteração, o campo modificado, o valor anterior e o novo valor.
### 4. Comentários
## GET /demandas/:id/comentarios
- Retorna os comentários associados a uma demanda específica.
## POST /demandas/:id/comentarios
- Cadastra um comentário em uma demanda
- Recebe o texto do comentário no corpo da requisição.
- O ID do usuário é obtido automaticamente por meio da autenticação.
- Exemplo de corpo da requisição:

{
  "texto": "A correção foi realizada e está pronta para revisão."
}
### 5. Dashboard
## GET /dashboard
- Retorna indicadores gerais das demandas, incluindo:
- Total de Demandas
- Quantidade por status
- Quantidade por prioridade
- Quantidade por tipo
- Demandas críticas em aberto
- Demandas próximas do prazo
- Exemplo:
- http://localhost:3000/dashboard
### 6. Teste da API
- As rotas da API foram testadas utilizando as seguintes ferramentas:
- Thunder Client.
- Postman.
- Navegador (para rotas GET).
