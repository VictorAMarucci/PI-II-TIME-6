// Autor: Leonardo Fiorini
// Integração com o backend

// Seleciona o formulário da página.
const formulario = document.querySelector("form");

// Seleciona os campos do formulário pelo atributo name.
const titulo = document.querySelector('[name="titulo"]');
const descricao = document.querySelector('[name="descricao"]');
const tipo = document.querySelector('[name="tipo"]');
const prioridade = document.querySelector('[name="prioridade"]');
const status = document.querySelector('[name="status"]');
const projeto = document.querySelector('[name="projeto"]');
const responsavel = document.querySelector('[name="responsavel"]');
const prazo = document.querySelector('[name="prazo"]');

// Define o status inicial da demanda como aberta e impede sua alteração pelo usuário.
status.value = "Aberta";
status.disabled = true;

// Função para mostrar erro
// Adiciona uma indicação visual ao campo e exibe uma mensagem de validação.
function mostrarErro(campo, mensagem) {
    // Adiciona a classe responsável por destacar o campo com erro.
    campo.classList.add("campo-erro");

    // Verifica o elemento que aparece logo depois do campo.
    let erro = campo.nextElementSibling;

    // Cria um elemento para a mensagem caso ainda não exista.
    if (!erro || !erro.classList.contains("mensagem-erro")) {
        erro = document.createElement("div");
        erro.classList.add("mensagem-erro");
        campo.insertAdjacentElement("afterend", erro);
    }

    // Define o texto que será exibido ao usuário.
    erro.textContent = mensagem;
}

// Função para limpar erro
// Remove a indicação visual e a mensagem de erro de um campo.
function limparErro(campo) {
    campo.classList.remove("campo-erro");

    // Busca a mensagem que aparece logo depois do campo.
    const erro = campo.nextElementSibling;

    // Remove a mensagem caso ela exista.
    if (erro && erro.classList.contains("mensagem-erro")) {
        erro.remove();
    }
}

// Carrega os usuários disponíveis para serem responsáveis
// Busca os usuários cadastrados no backend para preencher a seleção de responsáveis.
async function carregarUsuarios() {
    try {
        // Recupera o token de autenticação armazenado na sessão.
        const token = sessionStorage.getItem("token");

        // Faz uma requisição para buscar os usuários disponíveis.
        const resposta = await fetch("http://localhost:3000/usuarios", {
            headers: {
                // Envia o token para que o backend identifique o usuário autenticado.
                "Authorization": `Bearer ${token}`
            }
        });

        // Verifica se a requisição foi concluída com sucesso.
        if (!resposta.ok) {
            throw new Error("Erro ao buscar usuários");
        }

        // Converte a resposta do backend para JSON.
        const usuarios = await resposta.json();

        // Limpa as opções atuais e adiciona a opção inicial de seleção.
        responsavel.innerHTML = '<option value="">Selecione um responsável</option>';

        // Percorre os usuários recebidos para criar uma opção para cada um.
        usuarios.forEach(function (usuario) {
            const opcao = document.createElement("option");

            // Define o ID como valor da opção e mostra nome e perfil na tela.
            opcao.value = usuario.id;
            opcao.textContent = `${usuario.nome} (${usuario.perfil})`;

            // Adiciona a opção criada ao campo de responsáveis.
            responsavel.appendChild(opcao);
        });

    } catch (erro) {
        // Exibe no console qualquer problema ocorrido ao carregar os usuários.
        console.error("Erro ao carregar responsáveis:", erro);
    }
}

// Executa ao abrir a tela
// Carrega automaticamente os usuários assim que o script é executado.
carregarUsuarios();

// Envio do formulário para o backend
// Intercepta o envio padrão para realizar as validações e enviar os dados pela API.
formulario.addEventListener("submit", async function (evento) {
    // Impede que a página seja recarregada pelo envio tradicional do formulário.
    evento.preventDefault();

    // Controla se todos os campos obrigatórios foram preenchidos corretamente.
    let formularioValido = true;

    // Lista dos campos que precisam ser preenchidos.
    const campos = [titulo, descricao, projeto, prazo];

    // Validação dos campos obrigatórios
    // Percorre os campos e verifica se algum está vazio.
    campos.forEach(function (campo) {
        if (campo.value.trim() === "") {
            // Exibe uma mensagem no campo que não foi preenchido.
            mostrarErro(campo, "É necessário preencher este campo.");
            formularioValido = false;
        } else {
            // Remove possíveis mensagens antigas caso o campo esteja preenchido.
            limparErro(campo);
        }
    });

    // Interrompe o envio caso algum campo obrigatório esteja vazio.
    if (!formularioValido) {
        return;
    }

    // Monta o objeto que será enviado ao backend
    // Organiza os valores preenchidos em um objeto para enviar à API.
    const demanda = {
        titulo: titulo.value.trim(),
        descricao: descricao.value.trim(),
        tipo: tipo.value,
        prioridade: prioridade.value,
        projeto: Number(projeto.value),
        responsavel: responsavel.value,
        prazoFinalizacao: prazo.value
    };

    try {
        // Recupera novamente o token de autenticação da sessão.
        const token = sessionStorage.getItem("token");

        // Envia os dados da nova demanda para a rota de cadastro.
        const resposta = await fetch("http://localhost:3000/demandas", {
            // Utiliza POST para cadastrar uma nova demanda.
            method: "POST",
            headers: {
                // Informa que o corpo da requisição está no formato JSON.
                "Content-Type": "application/json",
                // Envia o token para autenticar a operação.
                "Authorization": `Bearer ${token}`
            },
            // Converte o objeto da demanda para JSON antes de enviá-lo.
            body: JSON.stringify(demanda)
        });

        // Converte a resposta do backend para acessar a mensagem retornada.
        const dados = await resposta.json();

        // Verifica se o cadastro foi realizado
        // Trata possíveis erros retornados pela API.
        if (!resposta.ok) {
            alert(dados.mensagem || "Erro ao cadastrar demanda.");
            return;
        }

        // Exibe a mensagem de sucesso retornada pelo backend.
        alert(dados.mensagem);

        // Limpa os campos do formulário após o cadastro.
        formulario.reset();

        // Restaura o status após limpar o formulário
        // Mantém o status inicial como aberta depois da limpeza.
        status.value = "Aberta";

    } catch (erro) {
        // Registra no console qualquer erro ocorrido durante o envio.
        console.error("Erro ao cadastrar demanda:", erro);
        // Informa ao usuário que não foi possível estabelecer comunicação com o servidor.
        alert("Não foi possível conectar ao servidor.");
    }
});

// Validação enquanto o usuário preenche os campos
// Reutiliza a lista de campos obrigatórios para acompanhar o preenchimento.
const campos = [titulo, descricao, projeto, prazo];

campos.forEach(function (campo) {
    // Verifica o campo enquanto o usuário digita.
    campo.addEventListener("input", function () {
        // Remove o erro assim que o campo deixa de estar vazio.
        if (campo.value.trim() !== "") {
            limparErro(campo);
        }
    });

    // Também verifica alterações feitas por seleção ou outros controles.
    campo.addEventListener("change", function () {
        if (campo.value.trim() !== "") {
            limparErro(campo);
        }
    });
});

// Limpa as mensagens de erro ao resetar o formulário
// Aguarda a limpeza padrão do formulário antes de remover as mensagens.
formulario.addEventListener("reset", function () {
    setTimeout(function () {
        // Percorre os campos obrigatórios e remove possíveis erros.
        campos.forEach(function (campo) {
            limparErro(campo);
        });
    }, 0);
});