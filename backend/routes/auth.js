const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const Usuario = require('../models/usuarioModel');

// 1. Departamentos libres (para registro.html)
router.get('/departamentos-libres', async (req, res) => {
    try {
        const deptos = await Usuario.obtenerDepartamentosLibres();
        res.json(deptos);
    } catch (error) {
        console.error("Error al obtener deptos:", error);
        res.status(500).json({ error: "Error interno" });
    }
});


// Rutas POST
router.post('/login', authController.login);
router.post('/recuperar', authController.recuperarContrasena);
router.post('/registrar-inquilino', authController.registrarInquilino);

module.exports = router;