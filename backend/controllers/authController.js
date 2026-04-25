const Usuario = require('../models/usuarioModel');
const db = require('../config/db');

const login = async (req, res) => {
    const { departamento, password } = req.body;
    try {
        const rows = await Usuario.findByCredentials(departamento, password);
        if (rows.length > 0) {
            res.json({ success: true, usuario: rows[0] });
        } else {
            res.status(401).json({ success: false, message: "Credenciales incorrectas" });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: "Error en el servidor" });
    }
};

// PROCESO DE REGISTRO ACTUALIZADO
const registrarInquilino = async (req, res) => {
    const { p_nombre, s_nombre, a_paterno, a_materno, correo, telefono, departamento, password, codigo, fecha_ingreso } = req.body;
    
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const sqlUser = `INSERT INTO usuarios 
            (p_nombre, s_nombre, a_paterno, a_materno, correo, telefono, departamento, password, codigo, rol) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'inquilino')`;
        
        await connection.query(sqlUser, [p_nombre, s_nombre, a_paterno, a_materno, correo, telefono, departamento, password, codigo]);

        await connection.query("UPDATE departamentos SET estado = 'ocupado' WHERE num_depto = ?", [departamento]);

        await connection.commit();
        res.json({ success: true, message: "Inquilino registrado y departamento asignado" });
    } catch (error) {
        await connection.rollback();
        console.error("Error en el registro:", error);
        res.status(500).json({ success: false, message: "Error al procesar el registro" });
    } finally {
        connection.release();
    }
};

const listarInquilinos = async (req, res) => {
    try {
        const inquilinos = await Usuario.obtenerInquilinos();
        res.json(inquilinos);
    } catch (error) {
        res.status(500).json({ success: false, message: "Error al obtener lista" });
    }
};

const recuperarContrasena = async (req, res) => {
    const { departamento, codigo } = req.body;
    try {
        const filas = await Usuario.findPasswordByCode(codigo, departamento);
        if (filas.length > 0) {
            res.json({ success: true, password: filas[0].password });
        } else {
            res.status(404).json({ success: false, message: "Código o departamento incorrectos" });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: "Error al recuperar" });
    }
};

const agendarVisita = async (req, res) => {
    const { nombre, contacto, fecha, hora } = req.body;
    const sql = "INSERT INTO visitas (nombre, contacto, fecha, hora) VALUES (?, ?, ?, ?)";
    try {
        await db.query(sql, [nombre, contacto, fecha, hora]);
        res.json({ success: true, message: "Cita guardada correctamente" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error en la base de datos" });
    }
};

const obtenerVisitas = async (req, res) => {
    try {
        const [rows] = await db.query("SELECT * FROM visitas WHERE estado = 'pendiente' ORDER BY fecha ASC");
        res.json(rows);
    } catch (error) {
        res.status(500).json({ success: false });
    }
};

module.exports = {
    login,
    registrarInquilino,
    listarInquilinos,
    recuperarContrasena,
    agendarVisita, 
    obtenerVisitas
};