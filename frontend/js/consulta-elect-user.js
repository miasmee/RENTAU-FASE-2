document.addEventListener('DOMContentLoaded', async () => {
    const mainContainer = document.getElementById('contenedor-principal');

// 1. Obtener departamento de la sesión 
let depto = sessionStorage.getItem('num_depto');

// Si no existe, intentamos extraerlo del objeto 'usuario' que suele guardar el login
if (!depto) {
        console.warn("No se encontró sesión activa en sessionStorage.");
        if (mainContainer) {
            mainContainer.innerHTML = `<div class="text-center py-20 text-slate-500">Inicia sesión para ver tu consumo.</div>`;
        }
        return;
    }
    
    console.log("✅ Consultando electricidad para el depto:", depto);
console.log("✅ Sesión detectada para el departamento:", depto);

    // 2. Función para cargar el consumo del mes actual
    async function cargarConsumoActual() {
        try {
            const response = await fetch(`http://localhost:3000/api/consumo-actual/${depto}`);
            const data = await response.json();

            const montoTxt = document.getElementById('monto-total');
            const kwhTxt = document.getElementById('kwh-consumidos');
            const periodoTxt = document.getElementById('periodo-actual');
            const badge = document.getElementById('payment-status-badge');
            const btn = document.getElementById('pay-button');
            const btnText = document.getElementById('pay-button-text');

            if (data && data.monto_total !== undefined) {
                const monto = Number(data.monto_total) || 0;
                const kwh = Number(data.kwh_periodo) || 0;

                montoTxt.innerText = monto.toFixed(2);
                kwhTxt.innerText = kwh;
                periodoTxt.innerText = formatearFecha(data.periodo) || 'Periodo actual';

                const plazoMsg = document.getElementById('mensaje-plazo');
                if (data.estado_pago === 'pendiente') {
                    plazoMsg.innerText = "⚠️ Tienes una semana a partir de la fecha de corte para realizar el pago.";
                } else {
                    plazoMsg.innerText = "";
                }

                // Lógica de estado de pago
                if (data.estado_pago === 'pagado') {
                    badge.innerText = "Pagado";
                    badge.className = "px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider status-badge-paid mb-2 inline-block";
                    btn.disabled = true;
                    btn.classList.add('bg-slate-300', 'cursor-not-allowed', 'opacity-50');
                    btnText.innerText = "RECIBO PAGADO";
                } else {
                    badge.innerText = "Pendiente de pago";
                    badge.className = "px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider status-badge-pending mb-2 inline-block";
                    btn.disabled = false;
                    btn.classList.remove('bg-slate-300', 'cursor-not-allowed', 'opacity-50');
                    btnText.innerText = "PAGAR RECIBO";
                }
            } else {
                montoTxt.innerText = "0.00";
                kwhTxt.innerText = "0";
                periodoTxt.innerText = "Sin registros";
                badge.innerText = "N/A";
                badge.className = "px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-400 mb-2 inline-block";
                btn.disabled = true;
                btnText.innerText = "SIN CONSUMO";
            }
            mainContainer.classList.remove('loading-hidden');
            mainContainer.classList.add('loading-visible');

        } catch (error) {
            console.error("Error en cargarConsumoActual:", error);
            mainContainer.innerHTML = `<div class="text-center py-20 text-red-500 font-bold">Error de conexión con el servidor.</div>`;
            mainContainer.classList.remove('loading-hidden');
        }
    }

    // 3. Función para cargar la tabla histórica
    async function cargarHistorial() {
    const tabla = document.getElementById('tabla-cuerpo');
    try {
        const response = await fetch(`http://localhost:3000/api/historial-usuario/${depto}`);
        const historial = await response.json();

        if (!historial || historial.length === 0) {
            tabla.innerHTML = `<tr><td colspan="4" class="px-8 py-10 text-center text-slate-400 italic">No hay historial disponible.</td></tr>`;
            return;
        }

        tabla.innerHTML = historial.map(item => {
            // 1. Validamos y convertimos datos numéricos para evitar errores de toFixed
            const montoH = Number(item.monto_total) || 0;
            const kwhH = Number(item.lectura_actual) - Number(item.lectura_anterior);

            // 2. Preparamos el objeto para el PDF (escapamos comillas para el onclick)
            // Esto envía todo el registro a la función de descarga que creamos antes
            const datosString = JSON.stringify(item).replace(/"/g, '&quot;');

            return `
                <tr class="hover:bg-slate-50 transition-colors border-b border-slate-100">
                    <td class="px-8 py-5">
                        <p class="text-sm font-bold text-rentau-navy">${formatearFecha(item.periodo)}</p>
                    </td>
                    <td class="px-8 py-5 text-center text-sm font-medium text-slate-600">
                        ${kwhH.toFixed(2)} kWh
                    </td>
                    <td class="px-8 py-5 text-center">
                        <button onclick="descargarRecibo(${datosString})" class="text-rentau-navy hover:text-rentau-gold transition-all hover:scale-110">
                            <i class="fa-solid fa-file-invoice-dollar text-xl"></i>
                        </button>
                    </td>
                    <td class="px-8 py-5 text-right font-bold text-rentau-navy">
                        $${montoH.toFixed(2)}
                    </td>
                </tr>
            `;
        }).join('');
    } catch (error) {
        console.error("Error en cargarHistorial:", error);
        tabla.innerHTML = `<tr><td colspan="4" class="px-8 py-10 text-center text-red-400">Error al conectar con el servidor.</td></tr>`;
    }
}
    await cargarConsumoActual();
    await cargarHistorial();
});

// Función global para el botón de descarga
window.descargarRecibo = function (id) {
    alert(`Preparando descarga del recibo #${id}...`);
};

function formatearFecha(fechaISO) {
    if (!fechaISO) return "N/A";
    const fecha = new Date(fechaISO);
    return fecha.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
        .replace(/^\w/, (c) => c.toUpperCase()); // Primera letra mayúscula
}

window.descargarRecibo = (datosRecibo) => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    const navy = [0, 45, 91]; 
    const gold = [218, 165, 32]; 

    const obtenerNombreMes = (fechaISO) => {
    const fecha = new Date(fechaISO);
    const meses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", 
                "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    // Usamos getUTCMonth para evitar desfases de zona horaria
    return `${meses[fecha.getUTCMonth()]} ${fecha.getUTCFullYear()}`;
};

    // 1. Encabezado y Logo Simulado
    doc.setFillColor(...navy);
    doc.rect(0, 0, 210, 40, 'F'); 
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text("RENTAU", 15, 25);
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Suministrador de Servicios Eléctricos", 15, 32);

    // 2. Cuadro de Resumen (Total a Pagar)
    doc.setFillColor(245, 245, 245);
    doc.rect(130, 50, 65, 30, 'F');
    
    doc.setTextColor(...navy);
    doc.setFontSize(9);
    doc.text("TOTAL A PAGAR:", 135, 60);
    doc.setFontSize(16);
    doc.text(`$${parseFloat(datosRecibo.monto_total).toFixed(2)} MXN`, 135, 72);

    // 3. Datos del Cliente / Servicio
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("CLIENTE:", 15, 55);
    doc.setFont("helvetica", "normal");
    doc.text(`${sessionStorage.getItem('nombre')}`, 15, 60);
    doc.text(`Departamento: ${datosRecibo.num_depto}`, 15, 65);
    
    doc.setFont("helvetica", "bold");
    doc.text("NO. DE SERVICIO (RMU):", 15, 80);
    doc.setFont("helvetica", "normal");
    doc.text(`00000-RENT-AU-${datosRecibo.id_consumo}`, 15, 85);

    // 4. Detalle del Consumo (Tabla)
    doc.autoTable({
        startY: 100,
        head: [['Concepto', 'Lectura Anterior', 'Lectura Actual', 'Consumo Total']],
        body: [[
            `Periodo: ${datosRecibo.periodo}`,
            `${datosRecibo.lectura_anterior} kWh`,
            `${datosRecibo.lectura_actual} kWh`,
            `${(datosRecibo.lectura_actual - datosRecibo.lectura_anterior).toFixed(2)} kWh`
        ]],
        headStyles: { fillStyle: 'F', fillColor: navy, textColor: 255 },
        styles: { halign: 'center' },
    });

    // 5. Pie de página y aviso
    const finalY = doc.lastAutoTable.finalY + 20;
    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text("Este es un comprobante digital generado por el sistema RENTAU.", 15, finalY);
    doc.text("Para cualquier aclaración, contacte a la administración del edificio.", 15, finalY + 5);

    // Descargar
    doc.save(`Recibo_Luz_${datosRecibo.num_depto}.pdf`);
};