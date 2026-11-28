// Autor: Lucas da Mata Prado
// Quando tiver um // Victor significa que o Victor fez

import express from 'express';
import cors from 'cors';
import { configurarRotasLogin } from './login';
import { configurarRotasDashboard } from './dashboard';
import { configurarRotasDemandas } from './demandas';
import { conectarOracle } from './db'; // Victor
import { configurarRotasFeriados } from './feriados'; 

const app = express();

async function iniciarServidor() {
    await conectarOracle(); // Victor -- Espera a conexao oracle funcionar antes de iniciar

    app.use(cors());
    app.use(express.json());

    app.get('/', (req, res) => {
        res.status(200).send('Servidor Express funcionando!');
    });

    // Registra as rotas de usuários
    configurarRotasLogin(app);
    configurarRotasDashboard(app);
    configurarRotasDemandas(app);
    configurarRotasFeriados(app);

    app.listen(3000, () => {
        console.log('Servidor rodando em http://localhost:3000');
    });
}

iniciarServidor().catch((erro) => {  // Victor -- Captura erros na inicializacao
    console.error('Erro ao iniciar o servidor:', erro);
});
