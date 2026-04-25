document.addEventListener('DOMContentLoaded', () => {
    const tablaBody = document.getElementById('tabla-inquilinos-body');
    let idSeleccionado = null;

    // Función global para cerrar y limpiar cualquier modal
    window.closeModal = (id) => {
        const modal = document.getElementById(id);
        if (modal) {
            modal.classList.remove('active');
            modal.classList.add('hidden');
        }

        document.body.style.overflow = 'auto';
    };

    // --- 2. CARGA DE DATOS ---
    async function cargarCondensado() {
        try {
            const res = await fetch('http://localhost:3000/api/inquilinos');
            if (!res.ok) throw new Error("Error en la carga de inquilinos");
            const inquilinos = await res.json();

            tablaBody.innerHTML = '';
            inquilinos.forEach(i => {
                const fila = document.createElement('tr');
                fila.className = "tr-hover border-b border-slate-50";
                fila.innerHTML = `
                    <td class="p-5">
                        <p class="text-sm font-bold text-rentau-navy uppercase">${i.p_nombre} ${i.a_paterno}</p>
                        <p class="text-[11px] text-slate-400 no-caps">${i.correo}</p>
                    </td>
                    <td class="p-5">
                        <span class="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-[11px] font-bold uppercase">
                            Depto ${i.departamento}
                        </span>
                    </td>
                    <td class="p-5 text-sm text-slate-600">${i.telefono || 'SIN TEL'}</td>
                    <td class="p-5 text-sm text-slate-600 italic">
                        ${new Date(i.fecha_ingreso).toLocaleDateString()}
                    </td>
                    <td class="p-5 text-center">
                        <span class="text-orange-500 font-bold"><i class="fa-solid fa-bolt mr-1"></i> --</span>
                    </td>
                    <td class="p-5 text-right flex justify-end gap-2">
                        <button onclick='abrirEdicion(${JSON.stringify(i)})' class="w-10 h-10 rounded-xl text-rentau-navy hover:bg-rentau-gold transition-all">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button onclick="prepararEliminacion(${i.id})" class="w-10 h-10 rounded-xl text-slate-300 hover:text-red-600 transition-all">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </td>
                `;
                tablaBody.appendChild(fila);
            });
        } catch (error) {
            console.error("Fallo al cargar inquilinos:", error);
        }
    }

    // --- 3. LÓGICA DE ELIMINACIÓN ---
    window.prepararEliminacion = (id) => {
        idSeleccionado = id;
        const modal = document.getElementById('delete-modal');
        if (modal) {
            modal.classList.add('active');
            modal.classList.remove('hidden');
        }
    };

    // Botón Confirmar Eliminar
    document.getElementById('btn-confirm-delete').onclick = async () => {
        try {
            const res = await fetch(`http://localhost:3000/api/inquilinos/${idSeleccionado}`, {
                method: 'DELETE'
            });
            if (res.ok) {
                location.reload(); 
            } else {
                alert("Error: No se pudo eliminar el registro.");
            }
        } catch (error) {
            console.error("Error de red:", error);
        } finally {
            closeModal('delete-modal');
        }
    };

    // Botón Cancelar Eliminar 
    const btnCancelDelete = document.getElementById('btn-cancel-delete');
    if (btnCancelDelete) {
        btnCancelDelete.onclick = () => closeModal('delete-modal');
    }

    // --- 4. LÓGICA DE EDICIÓN ---
    window.abrirEdicion = async (i) => {
        idSeleccionado = i.id;

        // Llenado de campos básicos
        document.getElementById('m-pNombre').value = i.p_nombre;
        document.getElementById('m-sNombre').value = i.s_nombre || '';
        document.getElementById('m-aPaterno').value = i.a_paterno;
        document.getElementById('m-aMaterno').value = i.a_materno || '';
        document.getElementById('m-correo').value = i.correo;
        document.getElementById('m-tel').value = i.telefono || '';

        // Carga dinámica de departamentos para el select de edición
        try {
            const resDeptos = await fetch('http://localhost:3000/api/departamentos-libres');
            const deptos = await resDeptos.json();
            const selectDepto = document.getElementById('m-depto');

            selectDepto.innerHTML = '';

            // 1. Agregar el depto actual del inquilino como primera opción
            const optActual = document.createElement('option');
            optActual.value = i.departamento;
            optActual.textContent = `DEPTO ${i.departamento} (Actual)`;
            selectDepto.appendChild(optActual);

            // 2. Agregar los que estén disponibles
            deptos.forEach(d => {
                if (d.num_depto !== i.departamento) {
                    const opt = document.createElement('option');
                    opt.value = d.num_depto;
                    opt.textContent = `DEPTO ${d.num_depto}`;
                    selectDepto.appendChild(opt);
                }
            });

            selectDepto.value = i.departamento;
        } catch (err) {
            console.error("Error cargando departamentos en edición:", err);
        }

        document.getElementById('editModal').classList.add('active');
        document.getElementById('editModal').classList.remove('hidden');
    };

    // Mostrar modal de confirmación antes de guardar cambios
    window.showConfirm = () => {
        document.getElementById('confirmModal').classList.add('active');
        document.getElementById('confirmModal').classList.remove('hidden');
    };

    // Guardado final (PUT)
    window.processSave = async () => {
        const data = {
            p_nombre: document.getElementById('m-pNombre').value,
            s_nombre: document.getElementById('m-sNombre').value,
            a_paterno: document.getElementById('m-aPaterno').value,
            a_materno: document.getElementById('m-aMaterno').value,
            correo: document.getElementById('m-correo').value,
            telefono: document.getElementById('m-tel').value,
            departamento: document.getElementById('m-depto').value,
            password: document.getElementById('m-pass').value,
            estado: 'activo' // Forzado a activo por diseño
        };

        try {
            const res = await fetch(`http://localhost:3000/api/inquilinos/${idSeleccionado}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            if (res.ok) {
                location.reload();
            } else {
                alert("Error 404: El servidor no reconoce la ruta. Revisa el orden en server.js");
            }
        } catch (error) {
            console.error("Error de conexión:", error);
        } finally {
            closeModal('confirmModal');
            closeModal('editModal');
        }
    };
    cargarCondensado();
});

// FUNCIONALIDAD DEL BUSCADOR
// Lógica para filtrar inquilinos por Nombre, Correo, Depto o Teléfono
document.addEventListener('DOMContentLoaded', () => {
    const buscador = document.querySelector('input[placeholder="BUSCAR INQUILINO..."]');
    
    if (buscador) {
        buscador.addEventListener('input', (e) => {
            const filtro = e.target.value.toLowerCase();
            const filas = document.querySelectorAll('#tabla-inquilinos-body tr');

            filas.forEach(fila => {
                const contenidoFila = fila.innerText.toLowerCase();

                if (contenidoFila.includes(filtro)) {
                    fila.style.display = ""; 
                } else {
                    fila.style.display = "none"; 
                }
            });
        });
    }
});
