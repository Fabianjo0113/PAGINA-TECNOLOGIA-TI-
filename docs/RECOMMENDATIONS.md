# Recomendaciones para la Evolución del Proyecto

Este documento resume las mejores prácticas y recomendaciones para asegurar que el portal de soporte y operaciones crezca de manera estable, confiable y organizada.

## Visión Futura: Hacia un Sistema Proactivo

El siguiente gran paso para potenciar el portal es evolucionar de un sistema reactivo a uno **proactivo e inteligente**. Esto se logrará a través del **Módulo de Tareas Inteligentes**, que automatizará la planificación y gestión del mantenimiento.

### 1. Generación Automática de Tareas
El sistema monitoreará el inventario en tiempo real y creará tareas de mantenimiento automáticamente basadas en disparadores (triggers) clave:
- **Tiempo:** Un equipo cumple más de 6 meses desde su último mantenimiento preventivo. **[COMPLETADO]**
- **Estado Crítico:** Un técnico marca un equipo con el estado "En Falla" o "Requiere Revisión". **[COMPLETADO]**
- **Nuevo Ingreso:** Se registra un nuevo equipo en el inventario que necesita una configuración inicial. **[COMPLETADO]**

### 2. Priorización y Asignación con IA
Una vez generada la tarea, un flujo de IA (usando Genkit) la analiza para:
- **Sugerir una Prioridad:** Clasifica la tarea como Baja, Media, Alta o Urgente basándose en la criticidad del equipo, la ubicación y el tipo de fallo. **[COMPLETADO]**
- **Pre-asignar un Técnico:** Recomienda al técnico más adecuado considerando su ubicación actual (mismo municipio/regional). La lógica futura puede incluir carga de trabajo y especialidad. **[COMPLETADO]**

### 3. Integración con Módulos Existentes
El módulo de tareas se conectará de forma nativa con las demás herramientas del portal:
- **Viáticos:** Si una tarea requiere un viaje, el sistema permitirá generar un borrador de la solicitud de viático con un solo clic, precargando el destino y el motivo. **[COMPLETADO]**
- **e-lab:** Si el diagnóstico de una tarea determina la necesidad de un repuesto, se podrá crear un pedido en la tienda e-lab directamente desde la tarea. **[COMPLETADO]**
- **Actas:** Desde una tarea de mantenimiento se puede iniciar la creación del acta correspondiente con un solo clic, precargando los datos del equipo y usuario. **[COMPLETADO]**

Este enfoque transformará el área de TI de un modelo que reacciona a problemas a uno que los previene, optimizando recursos, reduciendo tiempos de inactividad y maximizando la vida útil de los activos.

---

## 1. Estabilidad (Prevenir Errores)

La estabilidad se centra en hacer que la aplicación sea resistente a fallos y errores inesperados.

### 1.1. Centralizar y Validar la Lógica de Negocio con Zod
- **Problema:** La lógica de validación dispersa puede llevar a inconsistencias.
- **Recomendación:** Continuar y expandir el uso de **Zod** para definir los esquemas de datos en `src/lib/schema.ts`. Este archivo debe ser la **única fuente de verdad** para la estructura de los datos.
- **Beneficio:** Asegura que cualquier dato que entre o salga de la base de datos sea válido, previniendo errores de corrupción de datos y fallos en tiempo de ejecución.

### 1.2. Estandarizar el Manejo de Errores en el Cliente
- **Problema:** El manejo de errores `try/catch` repetitivo en los componentes del cliente es verboso y propenso a inconsistencias.
- **Recomendación:** Crear un "wrapper" o utilidad de alto nivel para las `server actions` que centralice el manejo de errores. Esta función podría encargarse de mostrar notificaciones (`toast`) de manera uniforme para errores de red, validación o permisos.
- **Beneficio:** Código más limpio en los componentes, experiencia de usuario consistente ante errores y un único lugar para modificar la lógica de notificaciones.

## 2. Confiabilidad (Datos Íntegros y Consistentes)

La confiabilidad garantiza que los datos sean precisos y que la aplicación se comporte como se espera en todo momento.

### 2.1. Usar Transacciones de Firestore para Operaciones Atómicas
- **Problema:** Operaciones que modifican múltiples documentos (ej. actualizar stock y crear un registro de movimiento) pueden fallar a la mitad, dejando los datos en un estado inconsistente.
- **Recomendación:** Utilizar **`runTransaction`** de Firestore para cualquier operación que implique dos o más escrituras que deban tener éxito o fallar juntas. Ya lo usamos en la creación de actas y remisiones, y es un patrón a seguir.
- **Beneficio:** Garantiza la atomicidad y la integridad de los datos. Si la actualización de stock falla, el registro de movimiento no se creará, y viceversa.

### 2.2. Definir Claramente el Estado Global vs. Local
- **Problema:** Usar el estado global (Zustand/Context) para todo puede causar re-renders innecesarios y hacer que el flujo de datos sea difícil de seguir.
- **Recomendación:** Establecer una regla clara:
    - **Estado Global (`zustand`):** Para datos compartidos por múltiples componentes no relacionados (ej. lista principal de inventario, perfil de usuario).
    - **Estado Local (`useState`):** Para datos específicos de un componente (ej. estado de un formulario, visibilidad de un modal).
- **Beneficio:** Mejora el rendimiento, simplifica el razonamiento sobre el estado y previene errores de sincronización.

## 3. Organización (Mantenibilidad y Escalabilidad)

Una buena organización del código facilita la incorporación de nuevos desarrolladores y la adición de nuevas funcionalidades.

### 3.1. Abrazar la Componetización (Componentes Pequeños)
- **Problema:** Los componentes "monolíticos" (con cientos de líneas de código) son difíciles de leer, probar y reutilizar.
- **Recomendación:** Descomponer agresivamente los componentes grandes. Por ejemplo, la página de `Inventario` podría dividirse en:
    - `InventoryTable`
    - `InventoryFilters`
    - `InventoryActions`
    - `InventoryKPIs`
- **Beneficio:** Fomenta la reutilización, facilita las pruebas unitarias y hace que el código sea mucho más legible.

### 3.2. Extraer la Lógica a Hooks Personalizados
- **Problema:** La lógica de negocio (filtrado, ordenamiento, cálculos) mezclada con el JSX en los componentes los hace complejos.
- **Recomendación:** Mover esta lógica a **hooks personalizados** (ej. `useInventoryFilters.ts`, `useViaticosStats.ts`). Un componente solo debería llamar al hook y recibir los datos y funciones que necesita.
- **Beneficio:** Componentes más "tontos" y centrados en la presentación, lógica reutilizable y fácil de probar de forma aislada.

### 3.3. Mantener la Separación Estricta Cliente-Servidor
- **Problema:** Realizar llamadas directas a la base de datos desde componentes de cliente es inseguro y acopla la vista a la implementación de la base de datos.
- **Recomendación:** Continuar con la excelente práctica de usar **Server Actions** (`src/lib/actions/*.ts`) para toda la comunicación con la base de datos. Los componentes de cliente *nunca* deben importar `firebase/firestore` directamente para escrituras.
- **Beneficio:** Mayor seguridad, código más organizado y la capacidad de cambiar la lógica del backend sin afectar el frontend.
