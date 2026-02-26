import type { DocumentoData } from './schema';

// Contenido de RECOMMENDATIONS.md como un objeto de documento
const recommendationsContent = `
<h2>Visión Futura: Hacia un Sistema Proactivo</h2>
<p>El siguiente gran paso para potenciar el portal es evolucionar de un sistema reactivo a uno <strong>proactivo e inteligente</strong>. Esto se logrará a través del <strong>Módulo de Tareas Inteligentes</strong>, que automatizará la planificación y gestión del mantenimiento.</p>
<h3>1. Generación Automática de Tareas</h3>
<p>El sistema monitoreará el inventario en tiempo real y creará tareas de mantenimiento automáticamente basadas en disparadores (triggers) clave:</p>
<ul>
    <li><strong>Tiempo:</strong> Un equipo cumple más de 6 meses desde su último mantenimiento preventivo.</li>
    <li><strong>Estado Crítico:</strong> Un técnico marca un equipo con el estado "En Falla" o "Requiere Revisión".</li>
    <li><strong>Nuevo Ingreso:</strong> Se registra un nuevo equipo en el inventario que necesita una configuración inicial.</li>
</ul>
<h3>2. Priorización y Asignación con IA</h3>
<p>Una vez generada la tarea, un flujo de IA (usando Genkit) la analizará para:</p>
<ul>
    <li><strong>Sugerir una Prioridad:</strong> Clasificará la tarea como Baja, Media, Alta o Urgente basándose en la criticidad del equipo, la ubicación y el tipo de fallo.</li>
    <li><strong>Pre-asignar un Técnico:</strong> Recomendará al técnico más adecuado considerando su ubicación actual (geolocalización), carga de trabajo y especialidad.</li>
</ul>
<h3>3. Integración con Módulos Existentes</h3>
<p>El módulo de tareas se conectará de forma nativa con las demás herramientas del portal:</p>
<ul>
    <li><strong>Viáticos:</strong> Si una tarea requiere un viaje, el sistema permitirá generar un borrador de la solicitud de viático con un solo clic, precargando el destino y el motivo.</li>
    <li><strong>e-lab:</strong> Si el diagnóstico de una tarea determina la necesidad de un repuesto, se podrá crear un pedido en la tienda e-lab directamente desde la tarea.</li>
    <li><strong>Actas:</strong> La tarea de mantenimiento culminará con la creación del acta, vinculando toda la trazabilidad.</li>
</ul>
<p>Este enfoque transformará el área de TI de un modelo que reacciona a problemas a uno que los previene, optimizando recursos, reduciendo tiempos de inactividad y maximizando la vida útil de los activos.</p>
<hr>
<h2>1. Estabilidad (Prevenir Errores)</h2>
<p>La estabilidad se centra en hacer que la aplicación sea resistente a fallos y errores inesperados.</p>
<h3>1.1. Centralizar y Validar la Lógica de Negocio con Zod</h3>
<ul>
    <li><strong>Problema:</strong> La lógica de validación dispersa puede llevar a inconsistencias.</li>
    <li><strong>Recomendación:</strong> Continuar y expandir el uso de <strong>Zod</strong> para definir los esquemas de datos en <code>src/lib/schema.ts</code>. Este archivo debe ser la <strong>única fuente de verdad</strong> para la estructura de los datos.</li>
    <li><strong>Beneficio:</strong> Asegura que cualquier dato que entre o salga de la base de datos sea válido, previniendo errores de corrupción de datos y fallos en tiempo de ejecución.</li>
</ul>
<h3>1.2. Estandarizar el Manejo de Errores en el Cliente</h3>
<ul>
    <li><strong>Problema:</strong> El manejo de errores <code>try/catch</code> repetitivo en los componentes del cliente es verboso y propenso a inconsistencias.</li>
    <li><strong>Recomendación:</strong> Crear un "wrapper" o utilidad de alto nivel para las <code>server actions</code> que centralice el manejo de errores. Esta función podría encargarse de mostrar notificaciones (<code>toast</code>) de manera uniforme para errores de red, validación o permisos.</li>
    <li><strong>Beneficio:</strong> Código más limpio en los componentes, experiencia de usuario consistente ante errores y un único lugar para modificar la lógica de notificaciones.</li>
</ul>
`;

export const defaultDocumentation: (DocumentoData & { id: string })[] = [
    {
        id: 'default-recommendations',
        title: 'Recomendaciones para la Evolución del Proyecto',
        slug: 'recomendaciones-evolucion-proyecto',
        description: 'Mejores prácticas y recomendaciones para asegurar que el portal crezca de manera estable, confiable y organizada.',
        content: recommendationsContent,
        tags: ['arquitectura', 'buenas prácticas', 'roadmap'],
        createdAt: new Date('2024-07-22').toISOString(),
    }
];
