// AUTOR: GUSTAVO MARTINS

async function carregarDashboard() {

    try {

        const resposta = await fetch('http://localhost:3000/dashboard');

        if (!resposta.ok) {
            throw new Error('Erro ao consultar dashboard');
        }

        const dados = await resposta.json();

        const tabela = document.getElementById('tabelaGeral');

        const prioridades = ['Crítica', 'Alta', 'Média', 'Baixa'];

        const tipos = ['Defeito', 'Tarefa', 'Melhoria', 'Documentação'];

        const totaisTipos = [0, 0, 0, 0];

        let totalGeral = 0;

        for (let i = 0; i < prioridades.length; i++) {

            let totalPrioridade = 0;

            for (let j = 0; j < tipos.length; j++) {

                const quantidade = Number(
                    dados.matriz?.[prioridades[i]]?.[tipos[j]] || 0
                );

                tabela.rows[i + 1].cells[j + 1].textContent = quantidade;

                totalPrioridade += quantidade;

                totaisTipos[j] += quantidade;
            }

            // Total de cada prioridade
            tabela.rows[i + 1].cells[5].textContent = totalPrioridade;

            totalGeral += totalPrioridade;
        }

        // Total de cada tipo
        for (let j = 0; j < tipos.length; j++) {

            tabela.rows[5].cells[j + 1].textContent = totaisTipos[j];

        }

        // Total geral de demandas
        tabela.rows[5].cells[5].textContent = totalGeral;


        // PRIORIDADE

        const tabelaPrioridade = document.getElementById('tabelaPrioridade');

        for (let i = 0; i < prioridades.length; i++) {

            tabelaPrioridade.rows[i + 1].cells[1].textContent =
                dados.prioridade[prioridades[i]] || 0;

        }

       
        //  TIPO

        const tabelaTipo = document.getElementById('tabelaTipo');

        for (let i = 0; i < tipos.length; i++) {

            tabelaTipo.rows[i + 1].cells[1].textContent =
                dados.tipo[tipos[i]] || 0;

        }


        // STATUS

        const listaStatus = ['Aberta', 'Em andamento', 'Em revisão', 'Concluída', 'Cancelada'];
        
        const tabelaStatus = document.getElementById('tabelaStatus');
        
        for (let i = 0; i < listaStatus.length; i++) {
        
            tabelaStatus.rows[i + 1].cells[1].textContent =
                dados.status[listaStatus[i]] || 0;
        
        }

        
        // CRÍTICAS EM ABERTO

        preencherTabela(
            'tabelaCriticas',
            dados.criticasEmAberto,
            ['titulo', 'responsavel', 'prioridade']
        );

        // PRAZOS PERTO DO FIM

        preencherTabela(
            'tabelaPrazos',
            dados.proximasDoPrazo,
            ['titulo', 'status', 'prazo']
        );


        console.log('Dashboard carregado com sucesso!');

    }

    catch (erro) {

        console.error('Erro ao carregar dashboard:', erro);

    }

}


// PREENCHER TABELAS DEMANDAS

function preencherTabela(id, lista, colunas) {

    const tabela = document.getElementById(id);

    if (!tabela) {
        console.error('Tabela não encontrada:', id);
        return;
    }

    // Remove as linhas antigas, preservando o cabeçalho
    while (tabela.rows.length > 1) {

        tabela.deleteRow(1);

    }

    // Caso não existam demandas
    if (!Array.isArray(lista) || lista.length === 0) {
        return;
    }

    // Percorre as demandas recebidas
    for (let i = 0; i < lista.length; i++) {

        const linha = tabela.insertRow();

        for (let j = 0; j < colunas.length; j++) {

            const celula = linha.insertCell();

            const campo = colunas[j];

            // Aceita propriedades minúsculas ou maiúsculas
            let valor = lista[i][campo];

            if (valor === undefined) {
                valor = lista[i][campo.toUpperCase()];
            }

            // Formata a data
            if (campo === 'prazo' && valor) {

                const data = new Date(valor);

                if (!isNaN(data.getTime())) {
                    valor = data.toLocaleDateString('pt-BR', {
                        timeZone: 'UTC'
                    });
                }

            }

            celula.textContent = valor || 'Não definido';

        }

    }

}

carregarDashboard();
