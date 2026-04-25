document.addEventListener('DOMContentLoaded', async () => {
    // 1. Referencias al DOM con validación
    const deptoSelect = document.getElementById('depto-select');
    const registroForm = document.getElementById('registro-form');
    const tituloForm = document.getElementById('formulario-titulo'); 
    const btnFinalizar = document.getElementById('btn-finalizar');

    const params = new URLSearchParams(window.location.search);
    const editId = params.get('edit');

    // --- 1. CARGAR DEPARTAMENTOS ---
    async function cargarDeptos(deptoActual = null) {
        if (!deptoSelect) return;

        try {
            const res = await fetch('http://localhost:3000/api/departamentos-libres');
            const deptos = await res.json();

            deptoSelect.innerHTML = '<option value="" disabled selected>Seleccione unidad...</option>';

            if (deptoActual) {
                const opt = document.createElement('option');
                opt.value = deptoActual;
                opt.textContent = `DEPTO ${deptoActual} (Actual)`;
                deptoSelect.appendChild(opt);
            }

            if (Array.isArray(deptos)) {
                deptos.forEach(d => {
                    const opt = document.createElement('option');
                    opt.value = d.num_depto;
                    opt.textContent = `DEPTO ${d.num_depto}`;
                    deptoSelect.appendChild(opt);
                });
            }

            if (deptoActual) deptoSelect.value = deptoActual;
        } catch (error) {
            console.error("❌ Error al cargar departamentos:", error);
        }
    }

    // --- 2. MODO EDICIÓN / REGISTRO ---
    if (editId) {
        if (tituloForm) tituloForm.innerText = "EDITANDO INQUILINO";
        if (btnFinalizar) btnFinalizar.innerText = "ACTUALIZAR CAMBIOS";

        try {
            const res = await fetch(`http://localhost:3000/api/inquilinos/${editId}`);
            if (!res.ok) throw new Error("No se pudo obtener el inquilino");

            const data = await res.json();

            const campos = {
                'p-nombre': data.p_nombre,
                's-nombre': data.s_nombre || '',
                'a-paterno': data.a_paterno,
                'a-materno': data.a_materno || '',
                'correo': data.correo,
                'tel': data.telefono,
                'pin': data.codigo_recuperacion || ''
            };

            for (const [id, valor] of Object.entries(campos)) {
                const el = document.getElementById(id);
                if (el) el.value = valor;
            }

            const elFecha = document.getElementById('fecha-ingreso');
            if (elFecha && data.fecha_ingreso) {
                elFecha.value = data.fecha_ingreso.split('T')[0];
            }

            await cargarDeptos(data.departamento);
        } catch (error) {
            console.error("❌ Error en Modo Edición:", error);
        }
    } else {
        // MODO NUEVO REGISTRO: Prevenir fechas imposibles
        cargarDeptos();
        const elFecha = document.getElementById('fecha-ingreso');
        if (elFecha) {
            const hoy = new Date().toISOString().split('T')[0];
            elFecha.setAttribute('max', hoy); 
            elFecha.value = hoy;              
        }
    }

    // --- 3. SUBMIT (POST o PUT) ---
    if (registroForm) {
        registroForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const getVal = (id) => document.getElementById(id)?.value || '';
            const hoy = new Date().toISOString().split('T')[0];

            // Constante unificada
            const datos = {
                p_nombre: getVal('p-nombre'),
                s_nombre: getVal('s-nombre'),
                a_paterno: getVal('a-paterno'),
                a_materno: getVal('a-materno'),
                correo: getVal('correo'),
                password: getVal('passInput'),
                codigo: getVal('pin'),
                telefono: getVal('tel'),
                departamento: deptoSelect?.value || '',
                fecha_ingreso: getVal('fecha-ingreso') || hoy,
                rol: 'inquilino',
                estado: 'activo'
            };

            const url = editId ? `http://localhost:3000/api/inquilinos/${editId}` : 'http://localhost:3000/api/registrar-inquilino';
            const metodo = editId ? 'PUT' : 'POST';

            try {
                const res = await fetch(url, {
                    method: metodo,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(datos)
                });

                const result = await res.json();
                if (result.success) {
                    mostrarModalExito(editId ? "¡Cambios guardados con éxito!" : "¡Inquilino registrado con éxito!");
                } else {
                    alert("Error del servidor: " + (result.message || "No se pudo completar la acción"));
                }
            } catch (error) {
                console.error("❌ Error en el envío del formulario:", error);
                alert("Error de conexión con el servidor.");
            }
        });
    }

    function mostrarModalExito(mensaje) {
        const modal = document.getElementById('success-modal');
        const elMsg = document.getElementById('modal-message');
        const btnAceptar = document.getElementById('btn-aceptar-modal');

        if (elMsg) elMsg.innerText = mensaje;
        if (modal) modal.classList.add('active');

        if (btnAceptar) {
            btnAceptar.onclick = () => {
                window.location.href = "condensado.html";
            };
        }
    }
});