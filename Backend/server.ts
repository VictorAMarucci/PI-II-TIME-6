import http, { IncomingMessage, ServerResponse } from 'http';

const server = http.createServer((req: IncomingMessage, res: ServerResponse) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Servidor funcionando!');
});

server.listen(3000, () => {
    console.log('Servidor rodando em http://localhost:3000');
});