
// Autor: Lucas da Mata Prado
// Quando tiver um // Victor significa que o Victor fez

// Importação do Express para criação e gerenciamento do servidor
import express from 'express';

// Importação do CORS para permitir requisições de outras origens
import cors from 'cors';

// Importação das funções responsáveis por configurar as rotas de cada parte do sistema
import { configurarRotasLogin } from './login';
import { configurarRotasDashboard } from './dashboard';
import { configurarRotasDemandas } from './demandas';
import { conectarOracle } from './db'; // Victor
import { configurarRotasFeriados } from './feriados';

const app = express();

// Função responsável por realizar as configurações e iniciar o servidor
async function iniciarServidor() {

    // Victor -- Espera a conexao oracle funcionar antes de iniciar
    await conectarOracle();

    // Habilita o CORS para permitir a comunicação com o servidor
    app.use(cors());

    // Permite receber e interpretar dados enviados no formato JSON
    app.use(express.json());

    // Rota principal utilizada para verificar se o servidor está funcionando
    app.get('/', (req, res) => {
        res.status(200).send('Servidor Express funcionando!');
    });

    // Registra as rotas de usuários
    configurarRotasLogin(app);

    // Registra as rotas responsáveis pelas informações do dashboard
    configurarRotasDashboard(app);

    // Registra as rotas responsáveis pelo gerenciamento das demandas
    configurarRotasDemandas(app);

    // Registra as rotas responsáveis pelas informações de feriados
    configurarRotasFeriados(app);

    // Inicia o servidor na porta 3000
    app.listen(3000, () => {
        console.log('Servidor rodando em http://localhost:3000');
    });
}

// Inicia o servidor e captura possíveis erros durante a inicialização
iniciarServidor().catch((erro) => { // Victor -- Captura erros na inicializacao
    console.error('Erro ao iniciar o servidor:', erro);
});
