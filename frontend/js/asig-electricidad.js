document.addEventListener('DOMContentLoaded', () => {
    const deptoSelect = document.getElementById('inquilino');
    const lecturaAnteriorInput = document.getElementById('lectura-anterior');
    const lecturaActualInput = document.getElementById('lectura-actual');
    const consumoDisplay = document.getElementById('consumo-total');
    const form = document.getElementById('elec-form');
    const tablaHistorial = document.querySelector('table tbody');
    
    // Referencias del Modal
    const modal = document.getElementById('action-modal');
    const modalBtn = document.getElementById('modal-confirm-btn');

    let editandoId = null;

    /**
     * NOTIFICACIÓN 
     */
    function mostrarNotificacion(titulo, mensaje, tipo = 'success', callback = null) {
        document.getElementById('modal-title').innerText = titulo;
        document.getElementById('modal-desc').innerText = mensaje;
        const iconCont = document.getElementById('modal-icon-container');
        const icon = document.getElementById('modal-icon');

        // Reset de clases para evitar duplicados
        iconCont.className = "w-16 h-16 rounded-full flex items-center justify-center text-2xl mx-auto mb-4 ";

        if (tipo === 'success') {
            iconCont.classList.add("bg-green-50", "text-green-500");
            icon.className = "fa-solid fa-circle-check";
            modalBtn.className = "flex-1 bg-rentau-navy text-white py-3 rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-lg";
        } else if (tipo === 'warning') {
            iconCont.classList.add("bg-amber-50", "text-amber-500");
            icon.className = "fa-solid fa-triangle-exclamation";
            modalBtn.className = "flex-1 bg-rentau-navy text-white py-3 rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-lg";
        } else {
            iconCont.classList.add("bg-red-50", "text-red-500");
            icon.className = "fa-solid fa-circle-xmark";
            modalBtn.className = "flex-1 bg-red-600 text-white py-3 rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-lg";
        }

        modalBtn.innerText = callback ? "Confirmar" : "Aceptar";
        modalBtn.onclick = () => {
            closeModal();
            if (callback) callback();
        };
        modal.classList.add('active');
    }

    window.closeModal = () => modal.classList.remove('active');

    /**
     * CÁLCULO DE CONSUMO
     */
    function calculateConsumo() {
        const anterior = parseFloat(lecturaAnteriorInput.value) || 0;
        const actual = parseFloat(lecturaActualInput.value) || 0;
        const total = actual - anterior;
        consumoDisplay.value = total > 0 ? total.toFixed(2) : "0";
    }

    lecturaActualInput.addEventListener('input', calculateConsumo);
    lecturaAnteriorInput.addEventListener('input', calculateConsumo);

    /**
     * CARGAR DEPARTAMENTOS
     */
    async function cargarDepartamentos() {
    try {
        const res = await fetch('http://localhost:3000/api/departamentos-ocupados');
        if (!res.ok) throw new Error("Respuesta no válida del servidor");
        
        const deptos = await res.json();
        deptoSelect.innerHTML = '<option value="" disabled selected>Seleccionar...</option>';
        
        deptos.forEach(d => {
            // Validación: Solo agregar si el inquilino existe y no es admin
            if (d.nombre_inquilino && !d.nombre_inquilino.toLowerCase().includes('admin')) {
                const opt = document.createElement('option');
                opt.value = d.num_depto;
                opt.textContent = `${d.num_depto} - ${d.nombre_inquilino}`;
                deptoSelect.appendChild(opt);
            }
        });
    } catch (e) { 
        console.error("Error deptos:", e);
        // Notar al usuario que la lista no cargó
        deptoSelect.innerHTML = '<option value="" disabled selected>Error al cargar lista</option>';
    }
}

    deptoSelect.addEventListener('change', async (e) => {
        if (editandoId) return; 
        try {
            const res = await fetch(`http://localhost:3000/api/ultima-lectura/${e.target.value}`);
            const data = await res.json();
            lecturaAnteriorInput.value = data.lectura_anterior || 0;
            lecturaActualInput.value = "";
            calculateConsumo();
        } catch (e) { console.error(e); }
    });

    /**
     * GUARDAR O ACTUALIZAR 
     */
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // 1. Validación de selección obligatoria
    if (!deptoSelect.value) {
        mostrarNotificacion("Campo Requerido", "Por favor, selecciona un departamento/inquilino.", "warning");
        return;
    }

    // 2. Validación de lógica de medidor
    if(parseFloat(lecturaActualInput.value) <= parseFloat(lecturaAnteriorInput.value)) {
        mostrarNotificacion("Error de Lectura", "La lectura actual debe ser mayor a la anterior para calcular el consumo.", "warning");
        return;
    }

    const url = editandoId ? `http://localhost:3000/api/actualizar-consumo/${editandoId}` : 'http://localhost:3000/api/registrar-consumo';
    const method = editandoId ? 'PUT' : 'POST';

    try {
        const res = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                num_depto: deptoSelect.value,
                lectura_anterior: lecturaAnteriorInput.value,
                lectura_actual: lecturaActualInput.value,
                periodo: document.getElementById('periodo').value + "-01"
            })
        });

        const data = await res.json();

        if (res.ok) {
            mostrarNotificacion("¡Operación Exitosa!", data.message || "Guardado en RENTAU.");
            form.reset();
            editandoId = null;
            consumoDisplay.value = "0";
            cargarHistorial();
        } else {
            // Aquí capturamos los errores de negocio (Deuda, duplicado)
            mostrarNotificacion("Acción Bloqueada", data.message || "No se pudo procesar.", "warning");
        }

    } catch (error) {
        console.error("Error técnico:", error);
        mostrarNotificacion("Error de Sistema", "El servidor envió una respuesta inválida. Revisa la consola o el server.js", "error");
    }
});

    /**
     * HISTORIAL Y ELIMINACIÓN
     */
    window.confirmarEliminar = (id) => {
        mostrarNotificacion("¿Eliminar registro?", "Esta acción es irreversible.", "error", async () => {
            await fetch(`http://localhost:3000/api/eliminar-consumo/${id}`, { method: 'DELETE' });
            cargarHistorial();
        });
    };

    window.prepararEdicion = (id, depto, ant, act, periodo) => {
        editandoId = id;
        deptoSelect.value = depto;
        lecturaAnteriorInput.value = ant;
        lecturaActualInput.value = act;
        document.getElementById('periodo').value = periodo.substring(0, 7);
        calculateConsumo();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    async function cargarHistorial() {
        const res = await fetch('http://localhost:3000/api/historial-consumos');
        const datos = await res.json();
        tablaHistorial.innerHTML = datos.map(reg => `
            <tr class="hover:bg-slate-50 transition-colors border-b border-slate-100">
                <td class="p-6 text-xs font-bold text-rentau-navy">${reg.periodo.substring(0,7)}</td>
                <td class="p-6 text-xs text-slate-600">${reg.num_depto}</td>
                <td class="p-6 text-xs text-slate-400">${reg.lectura_anterior}</td>
                <td class="p-6 text-xs text-slate-400">${reg.lectura_actual}</td>
                <td class="p-6"><span class="bg-yellow-50 text-rentau-gold text-[11px] font-bold px-3 py-1 rounded-lg">${(reg.lectura_actual - reg.lectura_anterior).toFixed(2)} kWh</span></td>
                <td class="p-6 flex justify-center gap-2">
                    <button onclick="prepararEdicion(${reg.id_consumo}, '${reg.num_depto}', ${reg.lectura_anterior}, ${reg.lectura_actual}, '${reg.periodo}')" class="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-all"><i class="fa-solid fa-pen text-[10px]"></i></button>
                    <button onclick="confirmarEliminar(${reg.id_consumo})" class="w-8 h-8 rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-all"><i class="fa-solid fa-trash text-[10px]"></i></button>
                </td>
            </tr>
        `).join('');
    }

    cargarDepartamentos();
    cargarHistorial();
});