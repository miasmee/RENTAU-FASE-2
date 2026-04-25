const mysql = require('mysql2/promise');
require('dotenv').config();

const dbName = process.env.DB_NAME || "rentau_db";


const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'rentau_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function initDB() {
    try {
        const tempConn = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            port: process.env.DB_PORT || 3306,
        });
        await tempConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
        await tempConn.end();

        // 1. Crear primero la tabla de departamentos (Tabla Maestra)
        await pool.query(`
            CREATE TABLE IF NOT EXISTS departamentos (
                num_depto VARCHAR(10) PRIMARY KEY,
                estado ENUM('disponible', 'ocupado') DEFAULT 'disponible'
            )
        `);

        // 2. Crear la tabla de usuarios con la Relación (Tabla Dependiente)
        await pool.query(`
            CREATE TABLE IF NOT EXISTS usuarios (
                id INT AUTO_INCREMENT PRIMARY KEY,
                p_nombre VARCHAR(50) NOT NULL,
                s_nombre VARCHAR(50),
                a_paterno VARCHAR(50) NOT NULL,
                a_materno VARCHAR(50),
                correo VARCHAR(100) NOT NULL UNIQUE,
                telefono VARCHAR(15),
                departamento VARCHAR(10) NOT NULL, 
                password VARCHAR(255) NOT NULL,
                codigo VARCHAR(4) NOT NULL,
                rol ENUM('admin', 'inquilino') DEFAULT 'inquilino',
                estado ENUM('activo', 'inactivo') DEFAULT 'activo',
                fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_depto FOREIGN KEY (departamento) REFERENCES departamentos(num_depto)
            )
        `);

        // 3. Insertar datos semilla 
        await pool.query(`INSERT IGNORE INTO departamentos (num_depto, estado) VALUES ('008', 'ocupado')`);
        
        await pool.query(`INSERT IGNORE INTO usuarios (p_nombre, s_nombre, a_paterno, a_materno, correo, departamento, password, codigo, rol) 
            VALUES ('Mia', 'Alexandra', 'Sanchez', 'Morante', 'mia@rentau.com', '008', '12345', '2230', 'inquilino')`);

        console.log("Base de datos y tablas inicializadas correctamente con relaciones.");
    } catch (error) {
        console.error("Error inicializando la base de datos:", error.message);
    }
}

initDB();
module.exports = pool;

