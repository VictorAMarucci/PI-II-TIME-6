import express from 'express';
import { configurarRotasLogin } from './login';

const app = express();

app.use(express.json());

app.get('/', (req, res) => {
    res.status(200).send('Servidor Express funcionando!');
});

// Registra as rotas de usuários
configurarRotasLogin(app);

app.listen(3000, () => {
    console.log('Servidor rodando em http://localhost:3000');
});