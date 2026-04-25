const db = require("../config/db");

class Usuario {
    static async findByCredentials(departamento, password) {
        const [rows] = await db.execute(
            "SELECT id, p_nombre, a_paterno, departamento, rol FROM usuarios WHERE departamento = ? AND password = ?",
            [departamento, password],
        );
        return rows;
    }

    static async crearInquilino(datos) {
        const {
            p_nombre,
            s_nombre,
            a_paterno,
            a_materno,
            correo,
            telefono,
            departamento,
            password,
            codigo
        } = datos;

        const sql = `INSERT INTO usuarios 
            (p_nombre, s_nombre, a_paterno, a_materno, correo, telefono, departamento, password, codigo, rol) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'inquilino')`;

        const [result] = await db.execute(sql, [
            p_nombre,
            s_nombre,
            a_paterno,
            a_materno,
            correo,
            telefono,
            departamento,
            password,
            codigo
        ]);
        return result;
    }

    static async obtenerDepartamentosLibres() {
        const [rows] = await db.execute(
            "SELECT num_depto FROM departamentos WHERE estado = 'disponible'"
        );
        return rows;
    }

    // RECUPERACIÓN
    static async findPasswordByCode(codigo, departamento) {
        const [rows] = await db.execute(
            "SELECT password FROM usuarios WHERE codigo = ? AND departamento = ?",
            [codigo, departamento],
        );
        return rows;
    }

    // LISTADO PARA EL PANEL DE ADMINISTRADOR
    static async obtenerInquilinos() {
        const [rows] = await db.execute(
            'SELECT id, p_nombre, s_nombre, a_paterno, a_materno, correo, telefono, departamento, estado FROM usuarios WHERE rol = "inquilino" ORDER BY departamento ASC',
        );
        return rows;
    }

    static async obtenerTodosInquilinos() {
    // Usamos p_nombre, s_nombre, etc., que son los nombres reales en tu tabla 'usuarios'
    const [rows] = await db.execute(
        'SELECT id, p_nombre, s_nombre, a_paterno, a_materno, correo, telefono, departamento, fecha_ingreso FROM usuarios WHERE rol = "inquilino"'
    );
    return rows;
}
}

module.exports = Usuario;