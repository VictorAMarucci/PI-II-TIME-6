// AUTOR: GUSTAVO MARTINS

// Busca os dados do backend e atualiza todas as tabelas do dashboard.
async function carregarDashboard() {

    try {

        // Faz uma requisição para buscar os indicadores do dashboard.
        const resposta = await fetch('http://localhost:3000/dashboard');

        // Verifica se a resposta da API foi bem-sucedida.
        if (!resposta.ok) {
            throw new Error('Erro ao consultar dashboard');
        }

        // Converte os dados recebidos para JSON.
        const dados = await resposta.json();

        // Recupera a tabela que apresenta a relação entre prioridades e tipos.
        const tabela = document.getElementById('tabelaGeral');

        // Define a ordem das prioridades utilizada na tabela.
        const prioridades = ['Crítica', 'Alta', 'Média', 'Baixa'];

        // Define os tipos de demanda exibidos na tabela.
        const tipos = ['Defeito', 'Tarefa', 'Melhoria', 'Documentação'];

        // Armazena os totais de cada tipo, começando todos em zero.
        const totaisTipos = [0, 0, 0, 0];

        // Acumula a quantidade total de demandas.
        let totalGeral = 0;

        // Percorre todas as prioridades para preencher a tabela geral.
        for (let i = 0; i < prioridades.length; i++) {

            // Armazena a soma de demandas da prioridade atual.
            let totalPrioridade = 0;

            // Percorre os tipos de demanda dentro da prioridade atual.
            for (let j = 0; j < tipos.length; j++) {

                // Busca a quantidade na matriz recebida do backend.
                // Caso algum valor não exista, considera zero.
                const quantidade = Number(
                    dados.matriz?.[prioridades[i]]?.[tipos[j]] || 0
                );

                // Preenche a célula correspondente à combinação de prioridade e tipo.
                tabela.rows[i + 1].cells[j + 1].textContent = quantidade;

                // Soma a quantidade ao total da prioridade atual.
                totalPrioridade += quantidade;

                // Soma a quantidade ao total geral daquele tipo.
                totaisTipos[j] += quantidade;
            }

            // Total de cada prioridade
            // Preenche a última coluna com a soma da prioridade atual.
            tabela.rows[i + 1].cells[5].textContent = totalPrioridade;

            // Adiciona o total da prioridade ao total geral de demandas.
            totalGeral += totalPrioridade;
        }

        // Total de cada tipo
        // Percorre os tipos para preencher a linha de totais da tabela.
        for (let j = 0; j < tipos.length; j++) {

            tabela.rows[5].cells[j + 1].textContent = totaisTipos[j];

        }

        // Total geral de demandas
        // Preenche a última célula com a soma de todas as demandas.
        tabela.rows[5].cells[5].textContent = totalGeral;


        // PRIORIDADE

        // Recupera a tabela que apresenta a quantidade de demandas por prioridade.
        const tabelaPrioridade = document.getElementById('tabelaPrioridade');

        // Percorre as prioridades e preenche suas respectivas quantidades.
        for (let i = 0; i < prioridades.length; i++) {

            tabelaPrioridade.rows[i + 1].cells[1].textContent =
                dados.prioridade[prioridades[i]] || 0;

        }

        // TIPO

        // Recupera a tabela que apresenta a quantidade de demandas por tipo.
        const tabelaTipo = document.getElementById('tabelaTipo');

        // Percorre os tipos e atualiza seus respectivos totais.
        for (let i = 0; i < tipos.length; i++) {

            tabelaTipo.rows[i + 1].cells[1].textContent =
                dados.tipo[tipos[i]] || 0;

        }


        // STATUS

        // Define os status disponíveis e recupera a tabela correspondente.
        const listaStatus = ['Aberta', 'Em andamento', 'Em revisão', 'Concluída', 'Cancelada'];
        const tabelaStatus = document.getElementById('tabelaStatus');

        // Percorre os status e preenche a quantidade de demandas em cada um.
        for (let i = 0; i < listaStatus.length; i++) {
            tabelaStatus.rows[i + 1].cells[1].textContent =
                dados.status[listaStatus[i]] || 0;
        }

        // CRÍTICAS EM ABERTO

        // Preenche a tabela com as demandas críticas que ainda não foram concluídas ou canceladas.
        preencherTabela(
            'tabelaCriticas',
            dados.criticasEmAberto,
            ['titulo', 'responsavel', 'prioridade']
        );

        // PRAZOS PERTO DO FIM

        // Preenche a tabela com as demandas que possuem prazo próximo.
        preencherTabela(
            'tabelaPrazos',
            dados.proximasDoPrazo,
            ['titulo', 'status', 'prazo']
        );


        // Informa no console que a atualização do dashboard foi concluída.
        console.log('Dashboard carregado com sucesso!');

    }

    catch (erro) {

        // Exibe possíveis erros ocorridos durante a busca ou atualização dos dados.
        console.error('Erro ao carregar dashboard:', erro);

    }

}


// PREENCHER TABELAS DEMANDAS

// Função genérica utilizada para preencher diferentes tabelas com listas de demandas.
// Recebe o ID da tabela, a lista de dados e os campos que devem ser exibidos.
function preencherTabela(id, lista, colunas) {

    // Localiza a tabela pelo ID informado.
    const tabela = document.getElementById(id);

    // Verifica se a tabela existe antes de tentar modificá-la.
    if (!tabela) {
        console.error('Tabela não encontrada:', id);
        return;
    }

    // Remove as linhas antigas, preservando o cabeçalho
    // Exclui todas as linhas de dados para evitar duplicações na atualização.
    while (tabela.rows.length > 1) {

        tabela.deleteRow(1);

    }

    // Caso não existam demandas
    // Interrompe o preenchimento quando a lista não é válida ou está vazia.
    if (!Array.isArray(lista) || lista.length === 0) {
        return;
    }

    // Percorre as demandas recebidas
    // Cria uma nova linha para cada demanda presente na lista.
    for (let i = 0; i < lista.length; i++) {

        const linha = tabela.insertRow();

        // Percorre os campos que devem aparecer em cada linha.
        for (let j = 0; j < colunas.length; j++) {

            // Cria uma nova célula na linha atual.
            const celula = linha.insertCell();

            // Identifica qual propriedade da demanda será exibida.
            const campo = colunas[j];

            // Aceita propriedades minúsculas ou maiúsculas
            // Primeiro tenta buscar o campo com o nome original.
            let valor = lista[i][campo];

            // Caso não encontre, tenta buscar o mesmo campo em letras maiúsculas.
            if (valor === undefined) {
                valor = lista[i][campo.toUpperCase()];
            }

            // Formata a data
            // Converte o prazo para uma data legível no padrão brasileiro.
            if (campo === 'prazo' && valor) {

                const data = new Date(valor);

                // Verifica se a data é válida antes de formatá-la.
                if (!isNaN(data.getTime())) {
                    valor = data.toLocaleDateString('pt-BR', {
                        // Evita alterações de dia causadas pela conversão de fuso horário.
                        timeZone: 'UTC'
                    });
                }

            }

            // Preenche a célula com o valor encontrado ou informa que ele não foi definido.
            celula.textContent = valor || 'Não definido';

        }

    }

}

// Executa o carregamento dos dados assim que o script é interpretado.
carregarDashboard();