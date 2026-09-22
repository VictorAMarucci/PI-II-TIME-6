// Autor: Lucas da Mata
alert("JavaScript funcionando!");
const formulario = document.getElementById("formlogin");
const usuario = document.getElementById("usuario_id");
const senha = document.getElementById("senha_id");
const mensagemErro = document.getElementById("mensagemErro");

formulario.addEventListener("submit", function(event) {

    event.preventDefault();
    mensagemErro.textContent= "";

    if (usuario.value === ""){
        mensagemErro.textContent = "O campo Usuário é obrigatório.";
        usuario.focus();
        return;
    }

    if (usuario.value.length < 3){
        mensagemErro.textContent = "O usuário deve possuir pelo menos 3 caracteres.";
        usuario.focus();
        return;
    }

    if (senha.value === ""){
        mensagemErro.textContent = "O campo Senha é obrigatório.";
        senha.focus();
        return;
    }

    if (senha.value.length < 8){
        mensagemErro.textContent = "A senha deve possuir pelo menos 8 caracteres.";
        senha.focus();
        return;
    }

    alert("Login Realizado com Sucesso!");
});