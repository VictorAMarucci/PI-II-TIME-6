
// Autor: Leonardo Fiorini
// Integração com o backend

const formulario = document.querySelector("form");

const titulo = document.querySelector('[name="titulo"]');
const descricao = document.querySelector('[name="descricao"]');
const tipo = document.querySelector('[name="tipo"]');
const prioridade = document.querySelector('[name="prioridade"]');
const status = document.querySelector('[name="status"]');
const projeto = document.querySelector('[name="projeto"]');
const responsavel = document.querySelector('[name="responsavel"]');
const prazo = document.querySelector('[name="prazo"]');

status.value = "Aberta";
status.disabled = true;

// Função para mostrar erro
function mostrarErro(campo, mensagem) {
    campo.classList.add("campo-erro");

    let erro = campo.nextElementSibling;

    if (!erro || !erro.classList.contains("mensagem-erro")) {
        erro = document.createElement("div");
        erro.classList.add("mensagem-erro");
        campo.insertAdjacentElement("afterend", erro);
    }

    erro.textContent = mensagem;
}

// Função para limpar erro
function limparErro(campo) {
    campo.classList.remove("campo-erro");

    const erro = campo.nextElementSibling;

    if (erro && erro.classList.contains("mensagem-erro")) {
        erro.remove();
    }
}

// Carrega os usuários disponíveis para serem responsáveis
async function carregarUsuarios() {
    try {
        const token = sessionStorage.getItem("token");

        const resposta = await fetch("http://localhost:3000/usuarios", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!resposta.ok) {
            throw new Error("Erro ao buscar usuários");
        }

        const usuarios = await resposta.json();

        responsavel.innerHTML = '<option value="">Selecione um responsável</option>';

        usuarios.forEach(function (usuario) {
            const opcao = document.createElement("option");

            opcao.value = usuario.id;
            opcao.textContent = `${usuario.nome} (${usuario.perfil})`;

            responsavel.appendChild(opcao);
        });

    } catch (erro) {
        console.error("Erro ao carregar responsáveis:", erro);
    }
}

// Executa ao abrir a tela
carregarUsuarios();

// Envio do formulário para o backend
formulario.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    let formularioValido = true;

    const campos = [titulo, descricao, projeto, prazo];

    // Validação dos campos obrigatórios
    campos.forEach(function (campo) {
        if (campo.value.trim() === "") {
            mostrarErro(campo, "É necessário preencher este campo.");
            formularioValido = false;
        } else {
            limparErro(campo);
        }
    });

    if (!formularioValido) {
        return;
    }

    // Monta o objeto que será enviado ao backend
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
        const token = sessionStorage.getItem("token");

        const resposta = await fetch("http://localhost:3000/demandas", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(demanda)
        });

        const dados = await resposta.json();

        // Verifica se o cadastro foi realizado
        if (!resposta.ok) {
            alert(dados.mensagem || "Erro ao cadastrar demanda.");
            return;
        }

        alert(dados.mensagem);

        formulario.reset();

        // Restaura o status após limpar o formulário
        status.value = "Aberta";

    } catch (erro) {
        console.error("Erro ao cadastrar demanda:", erro);
        alert("Não foi possível conectar ao servidor.");
    }
});

// Validação enquanto o usuário preenche os campos
const campos = [titulo, descricao, projeto, prazo];

campos.forEach(function (campo) {
    campo.addEventListener("input", function () {
        if (campo.value.trim() !== "") {
            limparErro(campo);
        }
    });

    campo.addEventListener("change", function () {
        if (campo.value.trim() !== "") {
            limparErro(campo);
        }
    });
});

// Limpa as mensagens de erro ao resetar o formulário
formulario.addEventListener("reset", function () {
    setTimeout(function () {
        campos.forEach(function (campo) {
            limparErro(campo);
        });
    }, 0);
});
