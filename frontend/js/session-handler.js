(function() {
    // 1. Verificación inmediata 
    const verificarSesion = () => {
        const nombre = sessionStorage.getItem('nombre_usuario');
        const rol = sessionStorage.getItem('rol_usuario');

        if (!nombre || !rol) {
            console.warn("Acceso no autorizado. Redirigiendo...");
            window.location.href = 'login.html';
            return false;
        }
        return true;
    };

    if (!verificarSesion()) return;

    document.addEventListener('DOMContentLoaded', () => {
        try {
            // 2. Extraemos los datos del almacén correcto
            const nombre = sessionStorage.getItem('nombre_usuario') || 'Usuario';
            const depto = sessionStorage.getItem('num_depto') || 'N/A';
            const rol = sessionStorage.getItem('rol_usuario') || 'invitado';

            const elNombre = document.getElementById('nombre-usuario-header');
            const elDepto = document.getElementById('depto-usuario-header');
            const elAvatar = document.getElementById('avatar-text');

            if (elNombre) elNombre.innerText = nombre;

            if (elAvatar && nombre) {
                const iniciales = nombre.split(' ')
                    .filter(n => n.length > 0)
                    .map(n => n[0])
                    .join('')
                    .toUpperCase()
                    .substring(0, 2);
                elAvatar.innerText = iniciales || '--';
            }

            if (elDepto) {
                if (rol === 'admin') {
                    elDepto.innerText = 'Administración';
                } else if (depto !== 'N/A') {
                    elDepto.innerText = `Departamento ${depto}`;
                } else {
                    elDepto.innerText = 'Residente';
                }
            }

            console.log("✅ Session handler: Datos de usuario cargados correctamente.");
        } catch (error) {
            console.error("❌ Error en session-handler.js:", error.message);
        }
    });
})();