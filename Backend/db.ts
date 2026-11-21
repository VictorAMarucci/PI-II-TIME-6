
// Autor: Victor de Almeida Marucci

// Carrega as variáveis de ambiente definidas no arquivo .env.
import 'dotenv/config';
import oracledb from 'oracledb';

// Pool utilizado para reaproveitar conexões com o Oracle,
// evitando criar uma nova conexão para cada operação.
let pool: oracledb.Pool | undefined;

// Inicializa o pool e verifica se a conexão com o Oracle está funcionando.
export async function conectarOracle(): Promise<void> {
    const usuario = process.env.DB_USER;
    const senha = process.env.DB_PASSWORD;
    const endereco = process.env.DB_CONNECT_STRING;

    // Verifica se as configurações necessárias foram definidas no .env.
    if (!usuario || !senha || !endereco) {
        throw new Error('Configurações do Oracle não encontradas no .env');
    }

    // Define os limites de conexões que poderão ser mantidas no pool.
    pool = await oracledb.createPool({
        user: usuario,
        password: senha,
        connectString: endereco,
        poolMin: 1,
        poolMax: 5,
        poolIncrement: 1
    });

    // Faz uma consulta simples para confirmar que o banco está acessível.
    const conexao = await pool.getConnection();

    try {
        await conexao.execute('SELECT 1 FROM DUAL');
        console.log('Conexão com Oracle deu certo');
    } finally {
        // Devolve a conexão ao pool após o teste.
        await conexao.close();
    }
}

// Disponibiliza uma conexão para os arquivos que precisarem executar comandos SQL.
export async function obterConexao(): Promise<oracledb.Connection> {
    if (!pool) {
        throw new Error('Pool de conexões Oracle não foi inicializado.');
    }

    return pool.getConnection();
}

// Fecha o pool quando não for mais necessário, liberando os recursos utilizados.
export async function fecharConexao(): Promise<void> {
    if (pool) {
        await pool.close(10);
        pool = undefined;
    }
}
