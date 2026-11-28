// Autor: Lucas da Mata Prado


import { Express, Request, Response } from 'express';

// Estrutura dos feriados retornados pela BrasilAPI
interface FeriadoNacional {
    date: string;
    name: string;
    type: string;
}

// Consulta os feriados nacionais de acordo com o ano informado
export async function buscarFeriadosNacionais(
    ano: number
): Promise<FeriadoNacional[]> {

    // Faz a requisição para a BrasilAPI
    const resposta = await fetch(
        `https://brasilapi.com.br/api/feriados/v1/${ano}`
    );

    // Verifica se a API respondeu corretamente
    if (!resposta.ok) {
        throw new Error('Falha ao consultar a BrasilAPI.');
    }

    // Converte a resposta da API para uma lista de feriados
    const feriados = await resposta.json() as FeriadoNacional[];

    return feriados;
}

// Configura a rota responsável por consultar os feriados
export function configurarRotasFeriados(app: Express) {

    // Consulta os feriados nacionais de um determinado ano
    app.get('/feriados', async (req: Request, res: Response) => {

        // Obtém o ano informado; caso não exista, utiliza o ano atual
        const ano = Number(
            req.query.ano || new Date().getFullYear()
        );

        // Verifica se o ano informado é válido
        if (!Number.isInteger(ano) || ano < 1900 || ano > 2100) {
            return res.status(400).json({
                mensagem: 'Ano inválido.'
            });
        }

        try {
            // Busca os feriados na BrasilAPI
            const feriados = await buscarFeriadosNacionais(ano);

            // Retorna a lista de feriados encontrada
            return res.status(200).json(feriados);

        } catch (erro) {
            console.error('Erro ao consultar a BrasilAPI:', erro);

            // Informa que não foi possível consultar o serviço externo
            return res.status(503).json({
                mensagem: 'Não foi possível consultar os feriados nacionais.'
            });
        }
    });
}
