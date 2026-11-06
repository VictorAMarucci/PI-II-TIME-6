
// Autor: Lucas da Mata

const formulario = document.getElementById("formlogin");

const usuario = document.getElementById("usuario_id");
const senha = document.getElementById("senha_id");

const erroUsuario = document.getElementById("erroUsuario");
const erroSenha = document.getElementById("erroSenha");

// Função para mostrar erro
function mostrarErro(campo, mensagem, elementoErro) {
    campo.classList.add("campo-erro");
    elementoErro.textContent = mensagem;
}

// Função para remover erro
function removerErro(campo, elementoErro) {
    campo.classList.remove("campo-erro");
    elementoErro.textContent = "";
}

// Validação do formulário
formulario.addEventListener("submit", function(event) {

    event.preventDefault();

    let formularioValido = true;

    // VALIDAÇÃO DO E-MAIL

if (usuario.value.trim() === "") {

    mostrarErro(usuario, "O campo E-mail é obrigatório.", erroUsuario);
    formularioValido = false;

} else if (!usuario.validity.valid) {

    mostrarErro(usuario, "Digite um e-mail válido.", erroUsuario);
    formularioValido = false;

} else {

    removerErro(usuario, erroUsuario);

}

    // VALIDAÇÃO DA SENHA

    if (senha.value === "") {

        mostrarErro(senha, "O campo Senha é obrigatório.", erroSenha);
        formularioValido = false;

    } else if (senha.value.length < 8) {

        mostrarErro(senha, "A senha deve possuir pelo menos 8 caracteres.", erroSenha);
        formularioValido = false;

    } else {

        removerErro(senha, erroSenha);

    }

    // IMPEDIR LOGIN SE HOUVER ERROS

    if (!formularioValido) {

        if (usuario.classList.contains("campo-erro")) {
            usuario.focus();
        } else {
            senha.focus();
        }

        return;
    }

    // REDIRECIONAR PARA O DASHBOARD

    window.location.href = "dashboard.html";

});

// REMOVER ERRO QUANDO O USUÁRIO CORRIGIR O CAMPO

usuario.addEventListener("input", function() {

    if (validarEmail(usuario.value.trim())) {
        removerErro(usuario, erroUsuario);
    }

});

senha.addEventListener("input", function() {

    if (senha.value.length >= 8) {
        removerErro(senha, erroSenha);
    }

});
