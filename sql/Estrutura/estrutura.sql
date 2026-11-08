CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    perfil VARCHAR(50) NOT NULL,
    senha VARCHAR(255) NOT NULL
);


-- rascunho de comando de como seria uma table usuarios