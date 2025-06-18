
import { z } from 'zod';

const EquipoDeviceDataSchema = z.object({
  modelo: z.string().trim().optional().default(''),
  serial: z.string().trim().optional().default(''),
  placa: z.string().trim().optional().default(''),
});

const EquiposEnum = [
  "ESCRITORIO", "MONITOR", "IMPRESORA", "ESCANER", "TELEFONO", "SWITCH", "ATRIL_DIGITURNO", "PANTALLA"
] as const;

type EquipoKey = typeof EquiposEnum[number];

// Each equipo (e.g., ESCRITORIO) will default to an object with empty strings for its fields.
const EquiposSchema = z.object(
  Object.fromEntries(
    EquiposEnum.map(key => [key, EquipoDeviceDataSchema.default({ modelo: '', serial: '', placa: '' })])
  ) as Record<EquipoKey, z.ZodDefault<typeof EquipoDeviceDataSchema>>
);


const ComponentesEnum = ["Disco", "Memoria", "Teclado", "Mouse", "Base", "Adaptador", "Otros"] as const;
type ComponenteKey = typeof ComponentesEnum[number];

const ComponentesSchema = z.object(
  Object.fromEntries(
    ComponentesEnum.map(key => [key, z.boolean().optional().default(false)])
  ) as Record<ComponenteKey, z.ZodOptional<z.ZodDefault<z.ZodBoolean>>>
).default({}); // If 'componentes' object is not provided, it defaults to an empty object, then each key gets its default (false).

const TaskItemSchema = z.object({
  aplica: z.boolean().optional().default(false),
  noAplica: z.boolean().optional().default(false),
}).default({ aplica: false, noAplica: false }); // Ensures a task item defaults to a defined structure

export const sanitizeTaskKey = (task: string) => task.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();

export const hardwareSoftwareTasksList = [
  "MANTENIMIENTO PREVENTIVO EQUIPO DE COMPUTO (Limpieza de partes internas y externas)",
  "MANTENIMIENTO PREVENTIVO DISPOSITIVOS DIGITURNO (Limpieza de partes internas y externas pantalla, Atril)",
  "LIMPIEZA, AJUSTES, CONFIGURACION DE DISPOSITIVOS (limpieza externa de impresoras, scanner, configuraciones)",
  "MANTENIMIENTO Y LIMPIEZA LOGICA (limpieza de archivos temporales, cache de navegador, con APLICACIÓN DE TABLA DE HOMOGENIZACION)",
  "REVISION DE APLICACIONES (verificar que las aplicaciones instaladas son homogenizadas), no cumple desinstalar",
  "FUNCIONAMIENTO DE APLICACIONES (Consultar al usuario, verificar que los accesos estén funcionales)",
  "VALIDAR ANTIVIRUS (verificar en la consola DE ANTIVIRUS \"TABLA DE HOMOGENIZACION\" que se encuentre instalado - actualizado), no cumple instalar.",
  "ACTUALIZAR INVENTARIO (Validar que el equipo y dispositivos se encuentren registrados en el inventario)"
];

export const conectividadTasksList = [
  "VERIFICACION DE DISPOSITIVOS TELECOMUNICACIONES (Realizar revisión física de dispositivos de conexión Módems, transceivers, conexiones)"
];

export const capacitacionTasksList = [
  "CAPACITACION EN SEGURIDAD DE LA INFORMACION Y RESPALDO SEGURO DE DATOS ONEDRIVE",
  "EXPLICAR EL PROCEDIMIENTO DE CAMBIO DE CONTRASEÑAS EN LA HERRAMIENTA AUTOSERVICIO",
  "INFORMAR AL USUARIO LOS CANALES DE CONTACTO DE LA MESA DE SERVICIO Y COMO DEBE USAR JSM, SI TIENE ALGUNA DUDA E INQUIETUD.",
  "ACLARACIONES, DUDAS, PREGUNTAS (preguntar al usuario si tiene alguna inquietud con algún tema específico)"
];

export const evidenciasTasksList = [
  "REGISTRO FOTOGRAFICO (evidencia fotográfica de toda la actividad realizada) ONEDRIVE",
  "REGISTRO ACTIVIDAD EN HERRAMIENTA DE PROYECTOS (Documentar y anexar formato checklist)",
  "Adjuntar formato firmado de viáticos"
];

const createTasksSchema = (tasks: string[]) => z.object(
    Object.fromEntries(
        tasks.map(task => [sanitizeTaskKey(task), TaskItemSchema.default({ aplica: false, noAplica: false })])
    )
);


export const ActaDataSchema = z.object({
  id: z.string().optional(),
  fechaCreacion: z.date().optional(), // Dates are handled by input components; not defaulting to empty string
  ano: z.string().min(4, "Año debe tener 4 dígitos").max(4).optional().default(''),
  mes: z.string().min(1, "Mes es requerido").max(2).optional().default(''),
  dia: z.string().min(1, "Día es requerido").max(2).optional().default(''),
  nombreUsuario: z.string().trim().min(1, "Nombre de usuario es requerido").optional().default(''),
  cedula: z.string().trim().min(1, "Cédula es requerida").optional().default(''),
  semestre: z.string().trim().optional().default(''),
  cargo: z.string().trim().optional().default(''),
  nivel: z.string().trim().optional().default(''),
  sede: z.string().trim().optional().default(''),
  piso: z.string().trim().optional().default(''),
  tel: z.string().trim().optional().default(''),
  
  equipos: EquiposSchema.default(Object.fromEntries(
    EquiposEnum.map(key => [key, { modelo: '', serial: '', placa: '' }])
  ) as Record<EquipoKey, { modelo: string, serial: string, placa: string }> ), // ensure 'equipos' itself defaults if optional, or its fields default
  
  componentes: ComponentesSchema.default(Object.fromEntries(
    ComponentesEnum.map(key => [key, false])
  ) as Record<ComponenteKey, boolean>),
  
  novedadEncontrada: z.string().trim().optional().default(''),

  hardwareSoftwareTasks: createTasksSchema(hardwareSoftwareTasksList).default(Object.fromEntries(
    hardwareSoftwareTasksList.map(task => [sanitizeTaskKey(task), { aplica: false, noAplica: false }])
  )),
  conectividadTasks: createTasksSchema(conectividadTasksList).default(Object.fromEntries(
    conectividadTasksList.map(task => [sanitizeTaskKey(task), { aplica: false, noAplica: false }])
  )),
  capacitacionTasks: createTasksSchema(capacitacionTasksList).default(Object.fromEntries(
    capacitacionTasksList.map(task => [sanitizeTaskKey(task), { aplica: false, noAplica: false }])
  )),
  evidenciasTasks: createTasksSchema(evidenciasTasksList).default(Object.fromEntries(
    evidenciasTasksList.map(task => [sanitizeTaskKey(task), { aplica: false, noAplica: false }])
  )),
  
  observaciones: z.string().trim().optional().default(''),
  
  firmaRecibiUsuario: z.string().trim().optional().default(''),
  firmaRecibiNombre: z.string().trim().optional().default(''),
  firmaRecibiFirma: z.string().trim().optional().default(''), 
  firmaEntregaUsuario: z.string().trim().optional().default(''),
  firmaEntregaNombre: z.string().trim().optional().default(''),
  firmaEntregaFirma: z.string().trim().optional().default(''),
});

export type ActaData = z.infer<typeof ActaDataSchema>;

export { 
  EquiposEnum,
  ComponentesEnum,
};
