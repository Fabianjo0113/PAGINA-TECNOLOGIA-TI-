
import { z } from 'zod';

const EquipoDeviceDataSchema = z.object({
  modelo: z.string().optional(),
  serial: z.string().optional(),
  placa: z.string().optional(),
}).default({});

const EquiposEnum = [
  "ESCRITORIO", "MONITOR", "IMPRESORA", "ESCANER", "TELEFONO", "SWITCH", "ATRIL_DIGITURNO", "PANTALLA"
] as const;

type EquipoKey = typeof EquiposEnum[number];

const EquiposSchema = z.object(
  Object.fromEntries(
    EquiposEnum.map(key => [key, EquipoDeviceDataSchema.optional()])
  ) as Record<EquipoKey, z.ZodOptional<typeof EquipoDeviceDataSchema>>
).default({});


const ComponentesEnum = ["Disco", "Memoria", "Teclado", "Mouse", "Base", "Adaptador", "Otros"] as const;
type ComponenteKey = typeof ComponentesEnum[number];

const ComponentesSchema = z.object(
  Object.fromEntries(
    ComponentesEnum.map(key => [key, z.boolean().optional().default(false)])
  ) as Record<ComponenteKey, z.ZodOptional<z.ZodBoolean>>
).default({});

const TaskItemSchema = z.object({
  aplica: z.boolean().optional().default(false),
  noAplica: z.boolean().optional().default(false),
}).default({});

// Helper to create sanitized keys for Zod schema from task descriptions
const sanitizeTaskKey = (task: string) => task.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();

const hardwareSoftwareTasksList = [
  "MANTENIMIENTO PREVENTIVO EQUIPO DE COMPUTO (Limpieza de partes internas y externas)",
  "MANTENIMIENTO PREVENTIVO DISPOSITIVOS DIGITURNO (Limpieza de partes internas y externas pantalla, Atril)",
  "LIMPIEZA, AJUSTES, CONFIGURACION DE DISPOSITIVOS (limpieza externa de impresoras, scanner, configuraciones)",
  "MANTENIMIENTO Y LIMPIEZA LOGICA (limpieza de archivos temporales, cache de navegador, con APLICACIÓN DE TABLA DE HOMOGENIZACION)",
  "REVISION DE APLICACIONES (verificar que las aplicaciones instaladas son homogenizadas), no cumple desinstalar",
  "FUNCIONAMIENTO DE APLICACIONES (Consultar al usuario, verificar que los accesos estén funcionales)",
  "VALIDAR ANTIVIRUS (verificar en la consola DE ANTIVIRUS \"TABLA DE HOMOGENIZACION\" que se encuentre instalado - actualizado), no cumple instalar.",
  "ACTUALIZAR INVENTARIO (Validar que el equipo y dispositivos se encuentren registrados en el inventario)"
];

const conectividadTasksList = [
  "VERIFICACION DE DISPOSITIVOS TELECOMUNICACIONES (Realizar revisión física de dispositivos de conexión Módems, transceivers, conexiones)"
];

const capacitacionTasksList = [
  "CAPACITACION EN SEGURIDAD DE LA INFORMACION Y RESPALDO SEGURO DE DATOS ONEDRIVE",
  "EXPLICAR EL PROCEDIMIENTO DE CAMBIO DE CONTRASEÑAS EN LA HERRAMIENTA AUTOSERVICIO",
  "INFORMAR AL USUARIO LOS CANALES DE CONTACTO DE LA MESA DE SERVICIO Y COMO DEBE USAR JSM, SI TIENE ALGUNA DUDA E INQUIETUD.",
  "ACLARACIONES, DUDAS, PREGUNTAS (preguntar al usuario si tiene alguna inquietud con algún tema específico)"
];

const evidenciasTasksList = [
  "REGISTRO FOTOGRAFICO (evidencia fotográfica de toda la actividad realizada) ONEDRIVE",
  "REGISTRO ACTIVIDAD EN HERRAMIENTA DE PROYECTOS (Documentar y anexar formato checklist)",
  "Adjuntar formato firmado de viáticos"
];

const createTasksSchema = (tasks: string[]) => z.object(
    Object.fromEntries(
        tasks.map(task => [sanitizeTaskKey(task), TaskItemSchema.optional()])
    )
).default({});


export const ActaDataSchema = z.object({
  id: z.string().optional(),
  fechaCreacion: z.date().optional(),
  ano: z.string().min(4, "Año debe tener 4 dígitos").max(4).optional(),
  mes: z.string().min(1, "Mes es requerido").max(2).optional(),
  dia: z.string().min(1, "Día es requerido").max(2).optional(),
  nombreUsuario: z.string().min(1, "Nombre de usuario es requerido").optional(),
  cedula: z.string().min(1, "Cédula es requerida").optional(),
  semestre: z.string().optional(),
  cargo: z.string().optional(),
  nivel: z.string().optional(),
  sede: z.string().optional(),
  piso: z.string().optional(),
  tel: z.string().optional(),
  
  equipos: EquiposSchema,
  componentes: ComponentesSchema,
  
  novedadEncontrada: z.string().optional(),

  hardwareSoftwareTasks: createTasksSchema(hardwareSoftwareTasksList),
  conectividadTasks: createTasksSchema(conectividadTasksList),
  capacitacionTasks: createTasksSchema(capacitacionTasksList),
  evidenciasTasks: createTasksSchema(evidenciasTasksList),
  
  observaciones: z.string().optional(),
  
  firmaRecibiUsuario: z.string().optional(),
  firmaRecibiNombre: z.string().optional(),
  firmaRecibiFirma: z.string().optional(), // Placeholder for signature data/URL
  firmaEntregaUsuario: z.string().optional(),
  firmaEntregaNombre: z.string().optional(),
  firmaEntregaFirma: z.string().optional(), // Placeholder for signature data/URL
});

export type ActaData = z.infer<typeof ActaDataSchema>;

// Exporting task lists for use in the form component
export { 
  hardwareSoftwareTasksList, 
  conectividadTasksList, 
  capacitacionTasksList, 
  evidenciasTasksList,
  EquiposEnum,
  ComponentesEnum,
  sanitizeTaskKey
};
