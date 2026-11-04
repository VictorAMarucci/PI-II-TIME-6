import express from 'express';

const app = express();

// Permite receber dados em JSON
app.use(express.json());

// Rota inicial para testar o servidor
app.get('/', (req, res) => {
    res.status(200).send('Servidor Express funcionando!');
});

// Inicializa o servidor
app.listen(3000, () => {
    console.log('Servidor rodando em http://localhost:3000');
});