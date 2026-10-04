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

formulario.addEventListener("submit", function (evento) {

    evento.preventDefault();

    if (titulo.value.trim() === "") {
        alert("Informe o título da demanda.");
        titulo.focus();
        return;
    }

    if (descricao.value.trim() === "") {
        alert("Informe a descrição da demanda.");
        descricao.focus();
        return;
    }

    if (projeto.value === "") {
        alert("Selecione um projeto.");
        projeto.focus();
        return;
    }

    if (prazo.value === "") {
        alert("Informe o prazo de finalização.");
        prazo.focus();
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
