// Autor: Lucas da Mata Prado
import express from 'express';
import cors from "cors";
import { configurarRotasLogin } from './login';
import { configurarRotasDashboard } from './dashboard';
import { configurarRotasDemandas } from './demandas';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.status(200).send('Servidor Express funcionando!');
});

// Registra as rotas de usuários
configurarRotasLogin(app);
configurarRotasDashboard(app);
configurarRotasDemandas(app);

app.listen(3000, () => {
    console.log('Servidor rodando em http://localhost:3000');
});
