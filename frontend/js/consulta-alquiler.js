document.addEventListener('DOMContentLoaded', () => {
    // Obtenemos los datos del departamento desde la sesión
    const depto = sessionStorage.getItem('num_depto');
    const nombreUsuario = sessionStorage.getItem('nombre_usuario');

    // Actualizamos el header con datos de sesión inmediatamente
    if (nombreUsuario) {
        document.getElementById('nombre-usuario-header').innerText = nombreUsuario;
        document.getElementById('avatar-text').innerText = nombreUsuario.substring(0, 2).toUpperCase();
    }
    if (depto) {
        document.getElementById('depto-usuario-header').innerText = `Departamento ${depto}`;
        cargarDatosAlquiler(depto);
    }
});

async function cargarDatosAlquiler(depto) {
    try {
// Dentro de la función cargarDatosAlquiler
const response = await fetch(`http://localhost:3000/api/alquiler-status/${depto}`);
        const data = await response.json();

        // 1. Actualizar Tarjeta Principal (Monto y Vencimiento)
        actualizarTarjetaPrincipal(data.pagoActual);

        // 2. Actualizar Barra de Racha y Mensaje
        actualizarBarraRacha(data.rachaPuntualidad);

        // 3. Llenar Tabla de Historial
        llenarTablaHistorial(data.historial);

    } catch (error) {
        console.error("Error al cargar datos de alquiler:", error);
        mostrarErrorCarga();
    }
}

function actualizarTarjetaPrincipal(pago) {
    const montoText = document.getElementById('monto-alquiler');
    const fechaText = document.getElementById('fecha-vencimiento');
    const badge = document.getElementById('payment-status-badge');
    const btnPago = document.getElementById('pay-button');
    const btnText = document.getElementById('pay-button-text');

    if (!pago) {
        montoText.innerHTML = "Al corriente <span class='text-lg font-medium text-slate-400'>MXN</span>";
        fechaText.innerText = "No tienes pagos pendientes por el momento.";
        badge.innerText = "PAGADO";
        badge.className = "px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider status-badge-paid mb-3 inline-block";
        
        // Deshabilitar botón
        btnPago.disabled = true;
        btnPago.classList.replace('bg-rentau-navy', 'bg-slate-200');
        btnPago.classList.remove('hover:bg-rentau-gold', 'shadow-lg');
        btnText.innerText = "SIN CARGOS";
        return;
    }

    // Si hay un pago pendiente
    montoText.innerHTML = `$${Number(pago.monto).toFixed(2)} <span class='text-lg font-medium text-slate-400'>MXN</span>`;
    
    // Formatear fecha: "14 de Marzo, 2026"
    const fecha = new Date(pago.fecha_vencimiento);
    const opciones = { day: 'numeric', month: 'long', year: 'numeric' };
    const fechaFormateada = fecha.toLocaleDateString('es-MX', opciones);
    fechaText.innerHTML = `Vence el: <span class="font-bold text-slate-700">${fechaFormateada}</span>`;
    
    badge.innerText = pago.estatus.toUpperCase();
    
    // Si está atrasado, cambiar color del badge
    if(pago.estatus.toLowerCase() === 'atrasado') {
        badge.className = "px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider status-badge-overdue mb-3 inline-block";
    }
}

function actualizarBarraRacha(puntos) {
    const rachaTexto = document.getElementById('racha-texto');
    const porcentajeTexto = document.getElementById('porcentaje-texto');
    const barra = document.getElementById('racha-barra');
    const mensajeBeneficio = document.getElementById('mensaje-beneficio');

    const puntosValidos = Math.min(Math.max(puntos, 0), 5); // Entre 0 y 5
    const porcentaje = (puntosValidos / 5) * 100;

    rachaTexto.innerText = `${puntosValidos}/5 pagos`;
    porcentajeTexto.innerText = `${porcentaje}% completado`;
    barra.style.width = `${porcentaje}%`;

    // Mensaje dinámico según la racha
    if (puntosValidos < 5) {
        const faltantes = 5 - puntosValidos;
        mensajeBeneficio.innerHTML = `
            <i class="fa-solid fa-circle-info mr-2 text-rentau-gold"></i>
            Mantén tu racha <strong>${faltantes} mes${faltantes > 1 ? 'es' : ''} más</strong>. Al completar 5 pagos puntuales, recibirás un 10% de descuento en tu renta.
        `;
    } else {
        mensajeBeneficio.innerHTML = `
            <i class="fa-solid fa-star mr-2 text-rentau-gold"></i>
            <strong>¡Felicidades!</strong> Has alcanzado la racha máxima. Tu próximo pago de alquiler incluirá un beneficio exclusivo.
        `;
    }
}

function llenarTablaHistorial(historial) {
    const tabla = document.getElementById('tabla-historial-alquiler');
    
    if (!historial || historial.length === 0) {
        tabla.innerHTML = `<tr><td colspan="5" class="px-8 py-10 text-center text-slate-400 italic">No hay historial de pagos registrado.</td></tr>`;
        return;
    }

    tabla.innerHTML = historial.map(item => {
        const fechaPago = item.fecha_pago 
            ? new Date(item.fecha_pago).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) 
            : '---';
            
        const mesPeriodo = new Date(item.periodo).toLocaleDateString('es-MX', { month: 'long' });

        return `
            <tr class="hover:bg-slate-50 transition-colors border-b border-slate-50">
                <td class="px-8 py-5">
                    <p class="text-sm font-bold text-rentau-navy">Alquiler ${mesPeriodo.charAt(0).toUpperCase() + mesPeriodo.slice(1)}</p>
                    <p class="text-[9px] text-slate-400 font-bold uppercase tracking-tighter">Folio: #${item.folio_ticket}</p>
                </td>
                <td class="px-8 py-5 text-sm text-slate-600">
                    ${fechaPago}
                </td>
                <td class="px-8 py-5 text-center">
                    <span class="px-3 py-1 ${item.es_puntual ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'} text-[8px] font-bold rounded-full border uppercase">
                        ${item.es_puntual ? 'A TIEMPO' : 'EXTEMPORÁNEO'}
                    </span>
                </td>
                <td class="px-8 py-5 text-center">
                    <button onclick="descargarTicketAlquiler('${item.folio_ticket}')" class="text-rentau-navy hover:text-rentau-gold transition-transform hover:scale-110">
                        <i class="fa-solid fa-file-arrow-down text-lg"></i>
                    </button>
                </td>
                <td class="px-8 py-5 text-right font-bold text-rentau-navy">$${Number(item.monto).toFixed(2)}</td>
            </tr>
        `;
    }).join('');
}

function mostrarErrorCarga() {
    document.getElementById('tabla-historial-alquiler').innerHTML = `
        <tr><td colspan="5" class="px-8 py-10 text-center text-red-400 italic">Error al conectar con el servicio de alquiler.</td></tr>
    `;
}

// Función preparada para generar el PDF (Fase 3)
window.descargarTicketAlquiler = (folio) => {
    console.log("Generando ticket para folio:", folio);
    alert("Próximamente: Descarga de ticket PDF para el folio " + folio);
};