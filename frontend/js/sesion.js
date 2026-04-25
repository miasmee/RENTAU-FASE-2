document.addEventListener("DOMContentLoaded", () => {
    // --- 1. SELECTORES PRINCIPALES ---
    const loginForm = document.getElementById("login-form");
    const errorEl = document.getElementById("error-message");
    const passwordInput = document.getElementById('password');
    const togglePassword = document.getElementById('togglePassword');
    const eyeIcon = document.getElementById('eyeIcon');
    
    // Selectores del Modal de Éxito/Bienvenida
    const successModal = document.getElementById('success-modal');
    const btnAccept = document.getElementById('btn-accept');
    const welcomeTitle = document.getElementById('welcome-title');
    const welcomeText = document.querySelector('#success-modal p');

    // Selectores del Modal de Recuperación
    const recoveryModal = document.getElementById('recovery-modal');
    const btnVerifyCode = document.getElementById('btn-verify-code');
    const linkRecuperar = document.querySelector('a[href="recuperar.html"]');

    let pendingRole = null; 

    // --- 2. MOSTRAR/OCULTAR CONTRASEÑA ---
    if (togglePassword && passwordInput) {
        togglePassword.addEventListener('click', () => {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            
            eyeIcon.classList.toggle('fa-eye');
            eyeIcon.classList.toggle('fa-eye-slash');
        });
    }

    // --- 3. GESTIÓN DE REDIRECCIÓN DINÁMICA ---
    const redirigirSegunRol = (rol) => {
        if (rol === "admin") {
            window.location.href = "./admin/inicioadmin.html";
        } else {
            window.location.href = "./inicioinquilino.html";
        }
    };

    // --- 4. LOGIN (POR DEPARTAMENTO) ---
    if (loginForm) {
        loginForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const departamento = document.getElementById("departamento").value;
            const password = document.getElementById("password").value;

            // Limpiar mensaje de error previo
            if (errorEl) errorEl.classList.add("hidden");

            try {
                const response = await fetch("http://localhost:3000/api/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ departamento, password })
                });

                const data = await response.json();

                if (data.success) {
    // 1. Preparamos el nombre completo
    const nombreCompleto = `${data.usuario.p_nombre} ${data.usuario.a_paterno}`;
    
    // 2. PERSISTENCIA UNIFICADA: Usamos sessionStorage para que consulta-alquiler.js lo encuentre
    sessionStorage.setItem("nombre_usuario", nombreCompleto);
    sessionStorage.setItem("num_depto", data.usuario.departamento);
    sessionStorage.setItem("rol_usuario", data.usuario.rol);

    // 3. También actualizamos estas para session-handler.js si decide usarlas
    sessionStorage.setItem("usuarioNombre", nombreCompleto);
    sessionStorage.setItem("usuarioDepto", data.usuario.departamento);
    sessionStorage.setItem("usuarioRol", data.usuario.rol);

    // CONFIGURACIÓN DEL MODAL
    if (welcomeTitle) welcomeTitle.innerText = `¡BIENVENIDO, ${data.usuario.p_nombre.toUpperCase()}!`;
    if (welcomeText) welcomeText.innerText = "Has iniciado sesión correctamente.";
    
    pendingRole = data.usuario.rol;
    if (successModal) successModal.classList.add('active');
}
                else {
                    if (errorEl) {
                        errorEl.innerText = data.message || "Credenciales incorrectas";
                        errorEl.classList.remove("hidden");
                    }
                }
            } catch (err) {
                console.error("Error de conexión:", err);
                if (errorEl) {
                    errorEl.innerText = "No se pudo conectar con el servidor.";
                    errorEl.classList.remove("hidden");
                }
            }
        });
    }

    // --- 5. RECUPERACIÓN POR CÓDIGO ---
    if (linkRecuperar && recoveryModal) {
        linkRecuperar.addEventListener('click', (e) => {
            e.preventDefault();
            recoveryModal.classList.add('active');
        });
    }

    if (btnVerifyCode) {
        btnVerifyCode.addEventListener('click', async () => {
            const departamento = document.getElementById('rec-dept').value;
            const codigo = document.getElementById('rec-code').value;

            if (!departamento || !codigo) {
                alert("Por favor, llena ambos campos.");
                return;
            }

            try {
                const response = await fetch("http://localhost:3000/api/recuperar", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ departamento, codigo })
                });

                const data = await response.json();

                if (data.success) {
                    if (recoveryModal) recoveryModal.classList.remove('active');
                    
                    if (welcomeTitle) welcomeTitle.innerText = "Clave Recuperada";
                    if (welcomeText) welcomeText.innerText = `Tu contraseña registrada es: ${data.password}`;
                    
                    pendingRole = null; // No redirigir al cerrar el modal de recuperación
                    if (successModal) successModal.classList.add('active');
                } else {
                    alert(data.message || "Datos incorrectos.");
                }
            } catch (err) {
                console.error("Error en recuperación:", err);
                alert("Error al procesar la solicitud.");
            }
        });
    }

    // --- 6. ACCIÓN GLOBAL AL ACEPTAR EL MODAL ---
    if (btnAccept) {
        btnAccept.addEventListener('click', () => {
            if (pendingRole) {
                redirigirSegunRol(pendingRole);
            } else {
                successModal.classList.remove('active');
            }
        });
    }
});