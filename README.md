# RENTAU: Sistema de Gestión Residencial y Control de Suministros

**RENTAU** es una plataforma integral diseñada para optimizar la administración de residencias estudiantiles en Zacatepec. Este proyecto aplica principios avanzados de ingeniería de software para digitalizar procesos de arrendamiento, control de suministros y comunicación entre administradores e inquilinos.

Actualmente, el repositorio refleja la **Fase 2** del desarrollo, destacando la integración de lógica de negocio compleja para la gestión de servicios y la integridad referencial de espacios habitacionales.

## Características Principales (Fase 2)

* **Gestión Integral de Inquilinos:** Control total sobre el ciclo de vida del arrendatario, desde el registro hasta la asignación dinámica de departamentos.
* **Asignación Manual de Servicio de Electricidad Automatizada de Energía:** Cálculo automático de consumo eléctrico basado en lecturas de medidor y tarifas escalonadas.
* **Sincronización de Inventario:** Actualización en tiempo real del estado de disponibilidad de los departamentos tras modificaciones administrativas.
* **Seguridad y Roles:** Persistencia de sesión y acceso restringido según el perfil de usuario (Admin/Inquilino).

## Módulos Implementados

### 1. Registro de inquilinos y bd del mismo
* **Registro de Inquilinos:** Alta de usuarios con validación de datos y asignación de habitación inicial.
* **Condensado de Inquilinos:** Panel administrativo para la edición de perfiles. Incluye lógica de backend que libera y ocupa departamentos automáticamente al detectar cambios de habitación.

### 2. Control de Electricidad: Asignación de Consumo de Electricidad y Consulta de Servicio.
* **Registro de Lecturas:** Captura de consumos mensuales con recuperación automática de la última lectura para evitar errores de captura.
* **Tarifado Inteligente:** Aplicación de fórmulas matemáticas para el cálculo de costos según el rango de KWh consumidos.
* **Historial de Consumo:** Tabla dinámica con acciones de edición y eliminación, permitiendo una auditoría completa del servicio.

### 3. Consulta Alquiler
* **Consulta de Alquiler:** Visualización de estatus de pagos (pendiente/pagado) y cálculo de rachas de puntualidad para el panel del inquilino.

## Tecnologías Utilizadas

### Frontend
* **HTML5 / CSS3** (Estructura y estilos).
* **Tailwind CSS** (Diseño responsivo).
* **JavaScript** (Lógica del cliente y consumo de APIs).

### Backend
* **Node.js / Express** (Servidor y API REST).
* **MySQL** (Base de datos relacional con Triggers y lógica de integridad).
* **Dotenv** (Gestión de variables de entorno).

## Estructura del Proyecto

* `frontend/js/`: Contiene la lógica específica por módulo (`asig-electricidad.js`, `consulta-elect-user.js`, etc.).
* `backend/server.js`: Punto de entrada con las rutas API actualizadas para la Fase 2.
* `backend/config/db.js`: Configuración de la conexión a la base de datos MySQL.

## Instalación y Configuración

1.  **Clonar el repositorio:** `git clone <URL_DEL_REPO>`
2.  **Configurar Base de Datos:** Importar el script SQL proporcionado en la carpeta de documentación.
3.  **Instalar Dependencias:** ```bash
    cd backend
    npm install
    ```
4.  **Iniciar Servidor:** `node server.js`

## API Endpoints (Fase 2)

* `GET /api/inquilinos` → Lista completa de inquilinos.
* `PUT /api/inquilinos/:id` → Actualiza datos de inquilino y sincroniza disponibilidad de departamentos.
* `POST /api/registrar-consumo` → Guarda nueva lectura de luz.
* `PUT /api/actualizar-consumo/:id` → Modifica registro de electricidad y recalcula monto.
* `GET /api/alquiler-status/:depto` → Obtiene estado de renta y racha de puntualidad. -- por implementar en conjunto con la fase 3

## Roadmap
[X] Implementar autenticación básica por roles. 
[X] Implementar reservación de citas. 
[X] Implementar centro de ayuda (faq). 
[X] Integración de alta de inquilinos. 
[ ] Sistema de notificaciones automáticas. 
[X] Integración de registro de Consumo de Electricidad. 
[ ] Integración de pagos de renta. 
[ ] Integración de pagos de servicio de electricidad. 
[ ] Integración de consultas de pagos de renta. 
[X] Integración de consultas de servicios de electricidad. 
[ ] Integración de actualización manual de pagos,
[ ] Integración de reportes estadísticos. 
[ ] Integración de seguimiento de fallas. 
[ ] Integración de reporte de avería. 
[ ] Integración de panel de Alertas. 
[ ] Integegración de contrato de arrendamiento.


# Contribuciones
Las contribuciones son bienvenidas. Haz un fork del proyecto. Crea una rama (git checkout -b feature/nueva-funcionalidad). Realiza tus cambios. Haz commit (git commit -m "Añadir nueva funcionalidad"). Haz push (git push origin feature/nueva-funcionalidad). Abre un Pull Request.

## Reporte de errores
Si encuentras algún error o bug, puedes abrir un issue en el repositorio de GitHub.

## Licencia
Este proyecto es de carácter académico y se distribuye bajo la Licencia MIT.

## Autores
Desarrollado por **Sánchez Morante Mia Alexandra** y **Basurto García América Yusleivy** como proyecto académico para la asignatura de Ingeniería de Software en el Instituto Tecnológico de Zacatepec.
