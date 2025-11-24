export const defaultPresentations = [
    { 
        id: 'remisiones', 
        title: 'Informe: Módulo de Remisiones', 
        slug: 'remisiones', 
        description: 'Formaliza y documenta el traslado de equipos entre sedes.',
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
        sections: [
            {
                title: 'Introducción',
                content: '<p>Este módulo de e-learning ofrece un curso de inducción estandarizado para los nuevos auxiliares de TI, cubriendo políticas, herramientas y procedimientos clave para su rol.</p>'
            }
        ] 
    },
    { 
        id: 'migracion-firebase', 
        title: 'Resumen: Migración de Firebase', 
        slug: 'migracion-firebase', 
        description: 'Análisis del caso de migración de un proyecto de Firebase.',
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
        sections: [
            {
                title: 'Introducción',
                content: '<p>Este módulo digitaliza y estandariza el proceso de solicitud, aprobación y legalización de viáticos, proporcionando transparencia y eficiencia en la gestión de gastos de viaje.</p>'
            }
        ] 
    },
    { 
        id: 'auxiliares', 
        title: 'Presentación para Auxiliares de TI', 
        slug: 'auxiliares', 
        description: 'Guía sobre el flujo de trabajo de mantenimiento y gestión de actas.',
        sections: [
            {
                title: 'Introducción',
                content: '<p>Una guía paso a paso para los auxiliares de TI sobre cómo realizar mantenimientos preventivos, registrar actas, gestionar inventario y utilizar las herramientas del portal de manera efectiva.</p>'
            }
        ] 
    },
];
