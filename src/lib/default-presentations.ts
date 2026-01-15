

export const defaultPresentations = [
    { 
        id: 'vision-del-proyecto', 
        title: 'Visión Integral y Manual de Funcionalidades', 
        slug: 'vision-del-proyecto', 
        description: 'Un recorrido exhaustivo por cada módulo del portal, explicando su propósito, funcionalidades y el valor que aporta a la organización.',
        createdAt: new Date('2024-07-19'),
    },
    { 
        id: 'impacto-organizacional', 
        title: 'Impacto Organizacional del Proyecto', 
        slug: 'impacto-organizacional', 
        description: 'Análisis del valor estratégico que el portal aporta a Mutualser.',
        createdAt: new Date('2024-07-20'),
    },
    { 
        id: 'proyecto-ti-completo', 
        title: 'Presentación de Proyecto: Portal de Soporte y Operaciones TI', 
        slug: 'proyecto-ti', 
        description: 'Una visión integral del proyecto, su arquitectura, objetivos y hoja de ruta para la transformación digital de las operaciones de TI.',
        createdAt: new Date('2024-07-18'),
    },
    { 
        id: 'remisiones', 
        title: 'Informe: Módulo de Remisiones', 
        slug: 'remisiones', 
        description: 'Formaliza y documenta el traslado de equipos entre sedes.',
        createdAt: new Date('2024-07-18'),
        sections: [
            {
                title: 'Justificación y Propósito',
                content: '<p>La gestión de remisiones es crucial para mantener un control de inventario preciso cuando los activos tecnológicos se mueven entre diferentes sedes y bodegas. Este módulo digitaliza el proceso, reemplazando las guías manuales en papel por un sistema centralizado y rastreable.</p><p>El objetivo principal es asegurar la trazabilidad de cada equipo, reducir errores humanos y proporcionar una visión clara del estado y ubicación de los activos en tiempo real.</p>'
            },
            {
                title: 'Flujo de Proceso',
                content: '<h3>1. Creación de la Guía de Remisión</h3><p>El proceso inicia cuando un técnico de soporte o un administrador de inventario necesita enviar equipos a otra sede. Se completa un formulario con detalles de origen, destino y los elementos a enviar (con serial, cantidad y descripción).</p><h3>2. Firma de Entrega</h3><p>La persona que despacha los equipos (generalmente el técnico) firma digitalmente el formulario, certificando el contenido del envío.</p><h3>3. Confirmación de Recepción</h3><p>Al llegar al destino, la persona que recibe los equipos verifica el contenido contra la guía de remisión digital. Si todo es correcto, firma digitalmente para confirmar la recepción.</p><h3>4. Cierre del Ciclo</h3><p>Una vez que se recibe la firma de conformidad, el estado de la remisión cambia a "Recibido" y el ciclo se completa.</p>'
            },
        ] 
    },
    { 
        id: 'prestamo-equipo', 
        title: 'Presentación: Préstamo de Equipos', 
        slug: 'prestamo-equipo', 
        description: 'Propuesta para la gestión de solicitudes y seguimiento de equipos.',
        createdAt: new Date('2024-07-18'),
        sections: [
            {
                title: 'Introducción',
                content: '<p>Este módulo permite gestionar el préstamo de equipos tecnológicos (portátiles, proyectores, etc.) a los colaboradores para eventos, viajes o contingencias. Centraliza las solicitudes y mejora el control sobre los activos prestados.</p>'
            }
        ] 
    },
    { 
        id: 'e-lab', 
        title: 'Informe: Tienda Interna "e-lab"', 
        slug: 'e-lab', 
        description: 'Digitaliza la solicitud de componentes y periféricos de TI.',
        createdAt: new Date('2024-07-18'),
        sections: [
            {
                title: 'Introducción',
                content: '<p>e-lab es la tienda interna de TI donde los técnicos y personal autorizado pueden solicitar componentes, repuestos y periféricos reacondicionados. Esto optimiza el uso de recursos y agiliza las reparaciones.</p>'
            }
        ] 
    },
    { 
        id: 'encuestas', 
        title: 'Informe: Encuestas de Satisfacción', 
        slug: 'encuestas', 
        description: 'Mide la satisfacción del usuario para la mejora continua.',
        createdAt: new Date('2024-07-18'),
        sections: [
            {
                title: 'Introducción',
                content: '<p>El módulo de encuestas permite medir la satisfacción de los usuarios después de recibir soporte técnico. La retroalimentación es clave para identificar áreas de mejora y optimizar la calidad del servicio.</p>'
            }
        ] 
    },
    { 
        id: 'curso-induccion', 
        title: 'Informe: Módulo Curso de Inducción', 
        slug: 'curso-induccion', 
        description: 'Estandariza la capacitación inicial para el equipo de TI.',
        createdAt: new Date('2024-07-18'),
        sections: [
            {
                title: 'Introducción',
                content: '<p>Este módulo de e-learning ofrece un curso de inducción estandarizado para los nuevos auxiliares de TI, cubriendo políticas, herramientas y procedimientos clave para su rol.</p>'
            }
        ] 
    },
    { 
        id: 'migracion-firebase', 
        title: 'Análisis de Proyecto: Portal de Soporte TI', 
        slug: 'migracion-firebase', 
        description: 'El caso de negocio, arquitectura y roadmap para la digitalización de operaciones.',
        createdAt: new Date('2024-07-18'),
        sections: [
            {
                title: 'Introducción',
                content: '<p>Análisis del proceso de migración de un proyecto de Firebase, detallando los desafíos, soluciones y lecciones aprendidas durante la transición a una nueva estructura de datos y reglas de seguridad.</p>'
            }
        ] 
    },
    { 
        id: 'flujo-general', 
        title: 'Flujograma General del Portal', 
        slug: 'flujo', 
        description: 'Diagrama de la interacción entre módulos y roles de usuario.',
        createdAt: new Date('2024-07-18'),
        sections: [
            {
                title: 'Introducción',
                content: '<p>Visualización del flujo de trabajo general del portal, mostrando cómo interactúan los diferentes módulos y cómo los roles de usuario determinan el acceso y las funcionalidades disponibles.</p>'
            }
        ] 
    },
    { 
        id: 'informe-viaticos', 
        title: 'Presentación: Flujo de Viáticos', 
        slug: 'informe-viaticos', 
        description: 'Visualización del proceso de solicitud y aprobación de viáticos.',
        createdAt: new Date('2024-07-18'),
        sections: [
            {
                title: 'Introducción',
                content: '<p>Este módulo digitaliza y estandariza el proceso de solicitud, aprobación y legalización de viáticos, proporcionando transparencia y eficiencia en la gestión de gastos de viaje.</p>'
            }
        ] 
    },
    { 
        id: 'auxiliares', 
        title: 'Informe Integral: Módulo de Gestión y Soporte', 
        slug: 'auxiliares', 
        description: 'Guía completa sobre los flujos de trabajo de mantenimiento y gestión de actas.',
        createdAt: new Date('2024-07-18'),
        sections: [
            {
                title: 'Introducción al Portal de Soporte',
                content: '<h2>¡Bienvenido al equipo de TI!</h2><p>Este portal es tu herramienta central para gestionar todas las actividades de soporte. Desde aquí, podrás registrar mantenimientos, solicitar préstamos de equipos, gestionar viáticos y mucho más. Esta guía te orientará en el flujo de trabajo principal: la creación de <b>Actas de Mantenimiento Preventivo</b> y su impacto en el inventario.</p>'
            },
            {
                title: 'Flujo de Trabajo General del Auxiliar de TI',
                content: '<h3>El ciclo de vida del soporte técnico se puede resumir en los siguientes pasos:</h3><ol><li><b>Programación:</b> Consulta el cronograma de mantenimientos en la sección de <b>Inventario General TI</b> para ver las tareas asignadas por municipio y fecha. Esto te permitirá planificar tu ruta y actividades del día.</li><li><b>Ejecución y Registro:</b> Al realizar un mantenimiento, crea una nueva <b>Acta de Mantenimiento Preventivo</b>.</li><li><b>Búsqueda de Datos:</b> Es <b>CRUCIAL</b> buscar primero el equipo por la <b>cédula del usuario</b> o el <b>serial del equipo</b>. Esto precarga la información y evita duplicar registros en el inventario.</li><li><b>Creación del Acta:</b> Completa todos los checklists, observaciones y recolecta las firmas digitales directamente en el formulario.</li><li><b>Finalización:</b> Al guardar el acta como "Finalizada", el sistema actualiza automáticamente el inventario, registrando la fecha del último mantenimiento.</li><li><b>Gestión Adicional:</b> Utiliza los módulos de <b>Préstamos</b>, <b>Remisiones</b> y <b>e-lab</b> según sea necesario para tu trabajo diario.</li></ol>'
            },
            {
                title: 'Paso 1: Consultar el Cronograma',
                content: '<p>Antes de iniciar tu jornada, dirígete a <b>Activos y Adquisiciones > Inventario General TI</b>. Dentro de esta página, encontrarás la pestaña <b>"Cronograma de Mantenimiento"</b>. Filtra por mes y regional para visualizar las tareas de mantenimiento preventivo que han sido programadas. Esto te permitirá planificar tu ruta y actividades del día.</p>'
            },
            {
                title: 'Paso 2: Crear el Acta de Mantenimiento',
                content: '<p>Una vez en el sitio, ve a <b>Gestión y Soporte > Actas > Nueva Acta en Blanco</b>. Aquí es donde registrarás toda la actividad.</p><h3>La Clave: Buscar Antes de Crear</h3><p>Para mantener la integridad de nuestro inventario, el primer paso dentro del formulario es siempre buscar la información existente:</p><ul><li><b>Buscar por Cédula:</b> Es la opción preferida. Ingresa la cédula del usuario y el sistema buscará en el inventario el equipo principal asignado a esa persona. Si lo encuentra, todos los datos del usuario y del equipo se cargarán automáticamente en el acta.</li><li><b>Buscar por Serial:</b> Si no encuentras al usuario por cédula, puedes buscar directamente por el número de serie del equipo principal (portátil o de escritorio). Esto también cargará la información del acta más reciente asociada a ese serial.</li></ul><p><b>¿Por qué es tan importante?</b> Al cargar los datos existentes, nos aseguramos de que el mantenimiento se asocie al activo correcto en el inventario, evitando la creación de registros duplicados.</p>'
            },
            {
                title: 'Paso 3: Completar y Finalizar el Acta',
                content: '<p>Con la información precargada, procede a completar los checklists, añadir observaciones detalladas sobre el estado del equipo y cualquier novedad encontrada. Finalmente, recolecta las firmas digitales tanto tuya como del usuario.</p><p>Al presionar <b>"Guardar y Finalizar"</b>, no solo almacenas el acta, sino que también actualizas el registro del equipo en el <b>Inventario General TI</b>, actualizando campos como "último escaneo" o "último login", lo que nos da una trazabilidad completa del ciclo de vida del activo.</p>'
            },
            {
                title: 'Otras Herramientas a tu Disposición',
                content: '<h3>Tienda e-lab</h3><p>Si durante un mantenimiento detectas que necesitas un repuesto (como un disco duro, memoria RAM, etc.), puedes solicitarlo a través de la <b>Tienda e-lab</b>. Crea un pedido y regístralo con un número de caso de Zonatic para seguimiento.</p><h3>Remisiones y Préstamos</h3><p>Utiliza los módulos de <b>Remisiones</b> para documentar el traslado de equipos entre sedes y el de <b>Préstamos</b> para formalizar la entrega temporal de equipos a los usuarios.</p><p>Dominar este flujo de trabajo es esencial para garantizar la eficiencia, la precisión del inventario y la calidad del servicio que ofrecemos.</p>'
            }
        ] 
    },
    { 
        id: 'gestion-operaciones', 
        title: 'Manual de Usuario: Gestión y Operaciones', 
        slug: 'gestion-operaciones', 
        description: 'Guía sobre la integración de Actas, Remisiones, Inventario y Cronograma.',
        createdAt: new Date('2024-07-18'),
        sections: [
             {
                title: 'Flujo de Trabajo y Metodología',
                content: '<p>Este manual detalla el ciclo de vida de las operaciones de soporte y logística de TI dentro del portal.</p>'
            },
        ] 
    },
];
