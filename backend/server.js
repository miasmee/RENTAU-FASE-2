const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const db = require("./config/db"); 
const authRoutes = require("./routes/auth");

const app = express();

// --- MIDDLEWARES ---
app.use(cors()); 
app.use(express.json()); 
app.use(express.static(path.join(__dirname, "../frontend")));

app.use((req, res, next) => {
    console.log(`📡 Petición: ${req.method} ${req.url}`);
    next();
});

// --- 1. MÓDULO: AGENDA DE VISITAS ---
app.post("/api/agendar-visita", async (req, res) => {
    const { nombre, contacto, fecha, hora } = req.body;
    const query = "INSERT INTO visitas (nombre, contacto, fecha, hora) VALUES (?, ?, ?, ?)";
    try {
        await db.query(query, [nombre, contacto, fecha, hora]);
        res.json({ success: true, message: "Cita registrada con éxito" });
    } catch (error) {
        console.error("Error al insertar visita:", error);
        res.status(500).json({ success: false, message: "Error al guardar la cita" });
    }
});

app.get("/api/visitas", async (req, res) => {
    try {
        const [rows] = await db.query("SELECT * FROM visitas ORDER BY fecha ASC, hora ASC");
        res.json(rows);
    } catch (error) {
        console.error("Error al obtener visitas:", error);
        res.status(500).json({ error: "Error al obtener las visitas" });
    }
});

app.put("/api/visitas/:id/confirmar", async (req, res) => {
    const { id } = req.params;
    try {
        await db.query("UPDATE visitas SET estado = 'confirmada' WHERE id = ?", [id]);
        res.json({ success: true, message: "Visita confirmada exitosamente" });
    } catch (error) {
        console.error("Error al confirmar visita:", error);
        res.status(500).json({ error: "No se pudo actualizar el estado" });
    }
});

app.delete("/api/visitas/:id", async (req, res) => {
    const { id } = req.params;
    try {
        const [result] = await db.query("DELETE FROM visitas WHERE id = ?", [id]);
        if (result.affectedRows > 0) {
            res.json({ success: true, message: "Cita eliminada correctamente" });
        } else {
            res.status(404).json({ success: false, message: "Visita no encontrada" });
        }
    } catch (error) {
        console.error("Error al eliminar visita:", error);
        res.status(500).json({ success: false, message: "Error interno en el servidor" });
    }
});

// --- 2. MÓDULO: CENTRO DE AYUDA (FAQ) ---
app.get("/api/faq", async (req, res) => {
    try {
        const [rows] = await db.query("SELECT * FROM faq ORDER BY pregunta ASC");
        res.json(rows);
    } catch (error) {
        console.error("Error al obtener FAQ:", error);
        res.status(500).json({ error: "Error en el servidor" });
    }
});

app.post("/api/faq", async (req, res) => {
    const { id, pregunta, respuesta } = req.body;
    try {
        if (id) {
            await db.query("UPDATE faq SET pregunta = ?, respuesta = ? WHERE id = ?", [pregunta, respuesta, id]);
        } else {
            await db.query("INSERT INTO faq (pregunta, respuesta) VALUES (?, ?)", [pregunta, respuesta]);
        }
        res.json({ success: true });
    } catch (error) {
        console.error("Error al guardar FAQ:", error);
        res.status(500).json({ success: false });
    }
});

app.delete("/api/faq/:id", async (req, res) => {
    const { id } = req.params;
    try {
        await db.query("DELETE FROM faq WHERE id = ?", [id]);
        res.json({ success: true });
    } catch (error) {
        console.error("Error al eliminar FAQ:", error);
        res.status(500).json({ success: false });
    }
});

// ==========================================
// --- NUEVOS MÓDULOS FASE 2 ---
// CONDENSADO
app.get('/api/inquilinos', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id, p_nombre, s_nombre, a_paterno, a_materno, correo, telefono, departamento, fecha_ingreso, estado FROM usuarios WHERE rol = "inquilino"');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/inquilinos/:id', async (req, res) => {
    const { id } = req.params;
    const { p_nombre, s_nombre, a_paterno, a_materno, correo, telefono, departamento, password, estado } = req.body;

    try {
        // 1. Obtener el departamento anterior antes de actualizar
        const [userOld] = await db.query('SELECT departamento FROM usuarios WHERE id = ?', [id]);
        const deptoAnterior = userOld[0]?.departamento;

        // 2. Actualizar datos del usuario
        let query = `UPDATE usuarios SET p_nombre=?, s_nombre=?, a_paterno=?, a_materno=?, correo=?, telefono=?, departamento=?, estado=?`;
        let params = [p_nombre, s_nombre, a_paterno, a_materno, correo, telefono, departamento, estado];

        if (password && password.trim() !== "") {
            query += `, password=? WHERE id=?`;
            params.push(password, id);
        } else {
            query += ` WHERE id=?`;
            params.push(id);
        }
        await db.query(query, params);

        // 3. Lógica de actualización de disponibilidad de departamentos
        if (deptoAnterior !== departamento) {
            // Liberar el departamento viejo
            if (deptoAnterior) {
                await db.query("UPDATE departamentos SET estado = 'disponible' WHERE num_depto = ?", [deptoAnterior]);
            }
            // Ocupar el departamento nuevo
            if (departamento) {
                await db.query("UPDATE departamentos SET estado = 'ocupado' WHERE num_depto = ?", [departamento]);
            }
        }

        res.json({ success: true, message: "Inquilino y departamentos actualizados" });
    } catch (error) {
        console.error("Error al actualizar inquilino:", error);
        res.status(500).json({ success: false, message: error.message });
    }
});

app.delete('/api/inquilinos/:id', async (req, res) => {
    try {
        const [result] = await db.query('DELETE FROM usuarios WHERE id = ?', [req.params.id]);
        if (result.affectedRows > 0) {
            res.json({ success: true });
        } else {
            res.status(404).json({ success: false, message: "Inquilino no encontrado" });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/api/ultima-lectura/:depto', (req, res) => {
    const { depto } = req.params;
    const query = `
        SELECT lectura_actual FROM consumos_electricidad 
        WHERE num_depto = ? 
        ORDER BY periodo DESC LIMIT 1
    `;

    db.query(query, [depto], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        
        // Si no hay registros previos, devolvemos 0 o un valor base
        const ultimaLectura = results.length > 0 ? results[0].lectura_actual : 0;
        res.json({ lectura_anterior: ultimaLectura });
    });
});

// --- RUTAS DE ELECTRICIDAD ---
app.get('/api/ultima-lectura/:depto', async (req, res) => {
    const { depto } = req.params;
    const query = `
        SELECT lectura_actual AS lectura_anterior 
        FROM consumos_electricidad 
        WHERE num_depto = ? 
        ORDER BY periodo DESC LIMIT 1
    `;
    try {
        const [results] = await db.query(query, [depto]);
        const ultimaLectura = results.length > 0 ? results[0].lectura_anterior : 0;
        res.json({ lectura_anterior: ultimaLectura });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// 3. Registrar consumo
app.post('/api/registrar-consumo', async (req, res) => {
    const { num_depto, lectura_anterior, lectura_actual, periodo } = req.body;
    try {
        // Validación de deuda
        const [deudas] = await db.query("SELECT id_consumo FROM consumos_electricidad WHERE num_depto = ? AND estado_pago = 'pendiente'", [num_depto]);
        if (deudas.length > 0) {
            return res.status(400).json({ success: false, message: "El inquilino tiene un recibo pendiente." });
        }

        // Validación de duplicado
        const [duplicados] = await db.query("SELECT id_consumo FROM consumos_electricidad WHERE num_depto = ? AND periodo = ?", [num_depto, periodo]);
        if (duplicados.length > 0) {
            return res.status(400).json({ success: false, message: "Ya existe un registro para este mes." });
        }

        const kwh = parseFloat(lectura_actual) - parseFloat(lectura_anterior);
        let monto = (Math.min(kwh, 75) * 0.98) + (Math.max(0, Math.min(kwh - 75, 65)) * 1.20) + (Math.max(0, kwh - 140) * 3.51);

        const sqlInsert = `INSERT INTO consumos_electricidad (num_depto, periodo, lectura_anterior, lectura_actual, monto_total, estado_pago) VALUES (?, ?, ?, ?, ?, 'pendiente')`;
        await db.query(sqlInsert, [num_depto, periodo, lectura_anterior, lectura_actual, monto]);
        
        res.json({ success: true, message: "Guardado en RENTAU correctamente." });
    } catch (err) {
        console.error("Error al registrar:", err);
        res.status(500).json({ success: false, message: "Error interno del servidor" });
    }
});
// Obtener solo departamentos que tienen un inquilino asignado
// 1. Obtener departamentos ocupados 
app.get('/api/departamentos-ocupados', async (req, res) => {
    const query = `
        SELECT d.num_depto, CONCAT(u.p_nombre, ' ', u.a_paterno) AS nombre_inquilino 
        FROM departamentos d
        JOIN usuarios u ON d.num_depto = u.departamento
        WHERE d.estado = 'ocupado'
    `;
    try {
        const [rows] = await db.query(query); // Usamos desestructuración [rows]
        res.json(rows);
    } catch (error) {
        console.error("❌ Error en departamentos-ocupados:", error.message);
        res.status(500).json({ error: "Error al consultar la base de datos" });
    }
});

app.get('/api/historial-consumos', async (req, res) => {
    try {
        const query = "SELECT *, (lectura_actual - lectura_anterior) as total_kwh FROM consumos_electricidad ORDER BY periodo DESC";
        const [results] = await db.query(query);
        res.json(results);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Eliminar Registro
app.delete('/api/eliminar-consumo/:id', async (req, res) => {
    try {
        await db.query("DELETE FROM consumos_electricidad WHERE id_consumo = ?", [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PANEL DEL INQUILINO ---
app.get('/api/consumo-actual/:depto', async (req, res) => {
    try {
        const query = `
            SELECT *, (lectura_actual - lectura_anterior) as kwh_periodo 
            FROM consumos_electricidad 
            WHERE num_depto = ? 
            ORDER BY periodo DESC LIMIT 1
        `;
        const [results] = await db.query(query, [req.params.depto]);
        res.json(results[0] || null); // Retorna null si no hay datos
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/historial-usuario/:depto', async (req, res) => {
    try {
        const query = `
            SELECT *, (lectura_actual - lectura_anterior) as kwh_periodo 
            FROM consumos_electricidad 
            WHERE num_depto = ? 
            ORDER BY periodo DESC
        `;
        const [results] = await db.query(query, [req.params.depto]);
        res.json(results);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/consumo-actual/:depto', async (req, res) => {
    try {
        const query = `SELECT *, (lectura_actual - lectura_anterior) as kwh_periodo FROM consumos_electricidad WHERE num_depto = ? ORDER BY periodo DESC LIMIT 1`;
        const [results] = await db.query(query, [req.params.depto]);
        res.json(results[0] || null);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/historial-usuario/:depto', async (req, res) => {
    try {
        const query = `SELECT *, (lectura_actual - lectura_anterior) as kwh_periodo FROM consumos_electricidad WHERE num_depto = ? ORDER BY periodo DESC`;
        const [results] = await db.query(query, [req.params.depto]);
        res.json(results);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// 3. Actualizar Registro de Consumo 
app.put('/api/actualizar-consumo/:id', async (req, res) => {
    const { id } = req.params;
    const { lectura_anterior, lectura_actual, periodo } = req.body;

    try {
        // Recalculamos el monto con las tarifas de RENTAU
        const kwh = parseFloat(lectura_actual) - parseFloat(lectura_anterior);
        let monto = (Math.min(kwh, 75) * 0.98) + 
                    (Math.max(0, Math.min(kwh - 75, 65)) * 1.20) + 
                    (Math.max(0, kwh - 140) * 3.51);

        const query = `
            UPDATE consumos_electricidad 
            SET lectura_anterior = ?, lectura_actual = ?, periodo = ?, monto_total = ? 
            WHERE id_consumo = ?
        `;

        const [result] = await db.query(query, [lectura_anterior, lectura_actual, periodo, monto, id]);

        if (result.affectedRows > 0) {
            res.json({ success: true, message: "Registro actualizado correctamente" });
        } else {
            res.status(404).json({ success: false, message: "No se encontró el registro" });
        }
    } catch (err) {
        console.error("❌ Error al actualizar:", err.message);
        res.status(500).json({ success: false, error: err.message });
    }
});

// MODULO 4 FASE 2 CONSULTAR ALQUILER
app.get('/api/alquiler-status/:depto', (req, res) => {
    const numDepto = req.params.depto;

    // Consulta para el pago pendiente actual
    const sqlActual = `SELECT monto, fecha_vencimiento, estatus FROM pagos_alquiler 
                    WHERE num_depto = ? AND estatus IN ('pendiente', 'atrasado') 
                    ORDER BY fecha_vencimiento ASC LIMIT 1`;

    // Consulta para la racha y el historial
    const sqlHistorial = `SELECT folio_ticket, periodo, fecha_pago, monto, es_puntual 
                        FROM pagos_alquiler WHERE num_depto = ? AND estatus = 'pagado' 
                        ORDER BY periodo DESC`;

    db.query(sqlActual, [numDepto], (err, currentResult) => {
        if (err) return res.status(500).send(err);

        db.query(sqlHistorial, [numDepto], (err, historyResult) => {
            if (err) return res.status(500).send(err);

            let racha = 0;
            for (let pago of historyResult) {
                if (pago.es_puntual) racha++;
                else break;
            }

            res.json({
                pagoActual: currentResult[0] || null,
                rachaPuntualidad: racha,
                historial: historyResult
            });
        });
    });
});
// ---  RUTAS DE AUTENTICACIÓN ---
app.use("/api", authRoutes);

// --- INICIO DEL SERVIDOR ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});


