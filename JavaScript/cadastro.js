// Autor: Leonardo Fiorini

const formulario = document.querySelector("form");

const titulo = document.querySelector('[name="titulo"]');
const descricao = document.querySelector('[name="descricao"]');
const tipo = document.querySelector('[name="tipo"]');
const prioridade = document.querySelector('[name="prioridade"]');
const status = document.querySelector('[name="status"]');
const projeto = document.querySelector('[name="projeto"]');
const responsavel = document.querySelector('[name="responsavel"]');
const prazo = document.querySelector('[name="prazo"]');

status.value = "aberta";
status.disabled = true;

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
function limparErro(campo) {
    campo.classList.remove("campo-erro");
    const erro = campo.nextElementSibling;
    if (erro && erro.classList.contains("mensagem-erro")) {
        erro.remove();
    }
}
formulario.addEventListener("submit", function (evento) {
    evento.preventDefault();
    let formularioValido = true;
    const campos = [titulo, descricao, projeto, prazo];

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
    const demanda = {
        titulo: titulo.value.trim(),
        descricao: descricao.value.trim(),
        tipo: tipo.value,
        prioridade: prioridade.value,
        status: "aberta",
        projeto: projeto.value,
        responsavel: responsavel.value,
        prazo: prazo.value,
        dataCriacao: new Date().toISOString(),
        dataAtualizacao: new Date().toISOString()
    };
    console.log("Demanda cadastrada:", demanda);
    alert("Demanda cadastrada com sucesso!");
    formulario.reset();
    status.value = "aberta";
});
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
formulario.addEventListener("reset", function () {
    setTimeout(function () {
        campos.forEach(function (campo) {
            limparErro(campo);
        });
    }, 0);
});
