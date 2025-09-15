
import { z } from 'zod';

// Schema para Acta de Mantenimiento Preventivo (existente)
export const EquiposEnum = [
  "ESCRITORIO", "PORTATIL", "MONITOR", "IMPRESORA", "ESCANER", "TELEFONO", "SWITCH", "ATRIL_DIGITURNO", "PANTALLA"
] as const;

export const EquipoItemSchema = z.object({
  tipo: z.enum(EquiposEnum),
  modelo: z.string().trim().optional().default(''),
  serial: z.string().trim().optional().default(''),
  placa: z.string().trim().optional().default(''),
});


export const ComponentesEnum = ["Disco", "Memoria", "Teclado", "Mouse", "Base", "Adaptador", "Otros"] as const;
type ComponenteKey = typeof ComponentesEnum[number];

// Changed default for component checkboxes to true
const ComponentesSchema = z.object(
  Object.fromEntries(
    ComponentesEnum.map(key => [key, z.boolean().optional().default(true)])
  ) as Record<ComponenteKey, z.ZodOptional<z.ZodDefault<z.ZodBoolean>>>
).default(Object.fromEntries(
  ComponentesEnum.map(key => [key, true])
) as Record<ComponenteKey, boolean>);


const TaskItemSchema = z.object({
  aplica: z.boolean().optional().default(true),
  noAplica: z.boolean().optional().default(false),
}).default({ aplica: true, noAplica: false });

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

// Changed default for task list schemas to true
const createTasksSchema = (tasks: string[]) => z.object(
    Object.fromEntries(
        tasks.map(task => [sanitizeTaskKey(task), TaskItemSchema.default({ aplica: true, noAplica: false })])
    )
).default(Object.fromEntries(
    tasks.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }])
));

export const ActaDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(), // Added by the server during saveActa
  serials: z.array(z.string()).optional(), // For easy querying by serial
  fechaCreacion: z.union([z.date(), z.string()]).optional(),
  fechaMantenimiento: z.union([z.date(), z.string()]).optional().default(() => new Date().toISOString()),
  nombreUsuario: z.string().trim().optional().default(''),
  cedula: z.string().trim().optional().default(''),
  semestre: z.string().trim().optional().default(''),
  cargo: z.string().trim().optional().default(''),
  nivel: z.string().trim().optional().default(''),
  sede: z.string().trim().optional().default(''),
  piso: z.string().trim().optional().default(''),
  tel: z.string().trim().optional().default(''),
  
  equipos: z.array(EquipoItemSchema).optional().default([]),
  
  componentes: ComponentesSchema,
  
  novedadEncontrada: z.string().trim().optional().default(''),

  hardwareSoftwareTasks: createTasksSchema(hardwareSoftwareTasksList),
  conectividadTasks: createTasksSchema(conectividadTasksList),
  capacitacionTasks: createTasksSchema(capacitacionTasksList),
  evidenciasTasks: createTasksSchema(evidenciasTasksList),
  
  observaciones: z.string().trim().optional().default(''),
  
  firmaRecibiNombre: z.string().trim().optional().default(''),
  firmaRecibiFirma: z.string().trim().optional().default(''), 
  firmaEntregaNombre: z.string().trim().optional().default(''),
  firmaEntregaFirma: z.string().trim().optional().default(''),
  
  encuestaCompletada: z.boolean().optional().default(false),
});

export type ActaData = z.infer<typeof ActaDataSchema>;

const EquipoEntregaRetiroItemSchema = z.object({
  placa: z.string().optional().default(''),
  sn: z.string().optional().default(''),
  marca: z.string().optional().default(''),
  modelo: z.string().optional().default(''),
});

const AccesoriosCpuSchema = z.object({
  dDuro: z.string().optional().default(''),
  memoria: z.string().optional().default(''),
  ddExt: z.string().optional().default(''),
  memoriaUsb: z.string().optional().default(''),
});

const AccesoriosPortatilSchema = z.object({
  maletin: z.boolean().optional().default(false),
  guaya: z.boolean().optional().default(false),
  adaptador: z.boolean().optional().default(false),
  docking: z.boolean().optional().default(false),
  baseDisipadora: z.boolean().optional().default(false),
});

const AccesoriosImpresoraSchema = z.object({
  mouse: z.string().optional().default(''),
  teclado: z.string().optional().default(''),
});

const AccesoriosOtroDispositivoSchema = z.object({
  otrosPerifericos: z.string().optional().default(''),
});

const SoftwareInstaladoItemSchema = z.object({
  software: z.string().optional().default(''),
  version: z.string().optional().default(''),
});

export const EntregaRetiroActaDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  fechaCreacion: z.union([z.date(), z.string()]).optional(),
  
  objetivo: z.string().default('Registrar informacion de equipos de computo, dispositivos y periféricos de carácter tecnológico suministrado/retirado por Mutual Ser Epss a los empleados de la organización.'),
  noCasoZonatic: z.string().optional().default(''),
  fecha: z.string().optional().default(''), // Podría ser z.date() y formatear en UI
  ubicacion: z.string().optional().default(''),
  tipoActa: z.enum(['ENTREGA', 'RETIRO']).optional(),
  
  nombreUsuario: z.string().optional().default(''),
  cedulaUsuario: z.string().optional().default(''),
  sede: z.string().optional().default(''),
  piso: z.string().optional().default(''),
  puesto: z.string().optional().default(''),
  telefono: z.string().optional().default(''),
  idUsuarioRed: z.string().optional().default(''),
  nombreEquipo: z.string().optional().default(''),
  responsable: z.string().optional().default(''),

  cpu: EquipoEntregaRetiroItemSchema.extend({ accesorios: AccesoriosCpuSchema.optional() }).optional(),
  monitor: EquipoEntregaRetiroItemSchema.optional(),
  portatil: EquipoEntregaRetiroItemSchema.extend({ accesorios: AccesoriosPortatilSchema.optional() }).optional(),
  impresora: EquipoEntregaRetiroItemSchema.extend({ accesorios: AccesoriosImpresoraSchema.optional() }).optional(),
  otroDispositivo: EquipoEntregaRetiroItemSchema.extend({ accesorios: AccesoriosOtroDispositivoSchema.optional() }).optional(),
  
  observacionesActa: z.string().optional().default(''),
  formateoDiscoTipo: z.string().optional().default(''), // e.g., "BAJO NIVEL", "NO APLICA"

  softwareInstalado: z.array(SoftwareInstaladoItemSchema).optional().default([{ software: '', version: '' }, { software: '', version: '' }, { software: '', version: '' }]), // Default with 3 empty rows

  entregadoPorNombre: z.string().optional().default(''),
  entregadoPorFirma: z.string().optional().default(''),
  recibidoPorNombre: z.string().optional().default(''),
  recibidoPorFirma: z.string().optional().default(''),
});
export type EntregaRetiroActaData = z.infer<typeof EntregaRetiroActaDataSchema>;

export const ItemRemisionSchema = z.object({
  serial: z.string().optional().default(''),
  cantidad: z.coerce.number().min(1).default(1),
  descripcion: z.string().optional().default(''),
});
export type ItemRemision = z.infer<typeof ItemRemisionSchema>;

export const RemisionDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  fechaCreacion: z.union([z.date(), z.string()]).optional(),
  fechaSolicitud: z.union([z.date(), z.string()]).optional().default(() => new Date().toISOString()),
  origen: z.string().trim().min(1, { message: 'El origen es requerido.' }).optional().default(''),
  destino: z.string().trim().min(1, { message: 'El destino es requerido.' }).optional().default(''),
  tiposItems: z.object({
    equipos: z.boolean().optional().default(false),
    facturas: z.boolean().optional().default(false),
    otros: z.boolean().optional().default(false),
  }).default({ equipos: false, facturas: false, otros: false }),
  elementos: z.array(ItemRemisionSchema).min(1, { message: "Debe haber al menos un elemento en la remisión." }).default([{ serial: '', cantidad: 1, descripcion: '' }]),
  observaciones: z.string().trim().optional().default(''),
  estado: z.enum(['Pendiente', 'Recibido']).default('Pendiente'),
  entregaNombre: z.string().trim().optional(),
  entregaCC: z.string().trim().optional(),
  entregaFirma: z.string().optional().default(''),
  recibeNombre: z.string().trim().optional().default(''),
  recibeCC: z.string().trim().optional(),
  recibeFirma: z.string().optional().default(''),
});
export type RemisionData = z.infer<typeof RemisionDataSchema>;

export const ProductSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(3, { message: "El nombre debe tener al menos 3 caracteres." }),
  description: z.string().min(10, { message: "La descripción debe tener al menos 10 caracteres." }),
  price: z.coerce.number().positive({ message: "El precio debe ser un número positivo." }),
  stock: z.coerce.number().int().min(0, { message: "El stock no puede ser negativo." }),
  category: z.string().optional().default(''),
  imageUrls: z.array(z.string().url({ message: "Debe ser una URL de imagen válida." })).optional().default([]),
  createdAt: z.union([z.date(), z.string()]).optional(),
});
export type ProductData = z.infer<typeof ProductSchema>;

export const OrderItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number(),
  quantity: z.number(),
  imageUrl: z.string().url().optional().or(z.literal('')),
});
export type OrderItem = z.infer<typeof OrderItemSchema>;

export const ShippingAddressSchema = z.object({
  fullName: z.string().min(1, "El nombre completo es requerido."),
  cedula: z.string().min(1, "La cédula es requerida."),
  address: z.string().min(1, "La dirección es requerida."),
  city: z.string().min(1, "La ciudad es requerida."),
  department: z.string().min(1, "El departamento es requerido."),
  zipCode: z.string().optional().default(''),
  phone: z.string().min(1, "El teléfono es requerido."),
});
export type ShippingAddress = z.infer<typeof ShippingAddressSchema>;

export const OrderSchema = z.object({
  id: z.string().optional(),
  userId: z.string().optional(),
  userEmail: z.string().email(),
  items: z.array(OrderItemSchema),
  totalPrice: z.number(),
  shippingAddress: ShippingAddressSchema,
  zonaticCaseNumber: z.string().min(1, "El número de caso Zonatic es requerido."),
  status: z.enum(['pending', 'processing', 'shipped', 'delivered', 'cancelled']).default('pending'),
  cancellationReason: z.string().optional(),
  createdAt: z.union([z.date(), z.string()]).optional(),
  orderNumber: z.string().optional(),
});
export type OrderData = z.infer<typeof OrderSchema>;

export const DispositivoAsociadoSchema = z.object({
  marcaModelo: z.string().optional().default(''),
  placa: z.string().optional().default(''),
  serial: z.string().optional().default(''),
  estado: z.string().optional().default(''),
});

const HistorialItemSchema = z.object({
  fecha: z.union([z.date(), z.string()]),
  usuario: z.string(),
  descripcion: z.string(),
});
export type HistorialItem = z.infer<typeof HistorialItemSchema>;

export const InventarioEquipoSchema = z.object({
  id: z.string().optional(),
  nombreEquipo: z.string().optional().default(''),
  activoFijo: z.string().optional().default(''),
  numeroSerie: z.string().min(1, 'El número de serie es requerido.'),
  modelo: z.string().optional().default(''),
  marca: z.string().optional().default(''),
  tipoEquipo: z.string().optional().default(''),
  estado: z.string().optional().default(''),
  enServicio: z.boolean().optional().default(false),
  responsable: z.string().optional().default(''),
  documentoIdentidad: z.string().optional().default(''), // Unified field
  cargo: z.string().optional().default(''),
  dependencia: z.string().optional().default(''),
  regional: z.string().optional().default(''),
  ubicacion: z.string().optional().default(''),
  auxiliarTI: z.string().optional().default(''),
  precioCompra: z.coerce.number().optional().default(0),
  fechaCompra: z.union([z.date(), z.string()]).optional(),
  fechaGarantia: z.union([z.date(), z.string()]).optional(),
  monitor: DispositivoAsociadoSchema.optional(),
  impresora: DispositivoAsociadoSchema.optional(),
  escaner: DispositivoAsociadoSchema.optional(),
  telefonoIp: DispositivoAsociadoSchema.optional(),
  otroDispositivo: DispositivoAsociadoSchema.optional(),
  createdAt: z.union([z.date(), z.string()]).optional(),
  historial: z.array(HistorialItemSchema).optional().default([]),
});
export type InventarioEquipoData = z.infer<typeof InventarioEquipoSchema>;

export const UserProfileSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  displayName: z.string().optional(),
  photoURL: z.string().url().or(z.literal('')).optional().nullable(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  cargo: z.string().optional(),
  phoneNumber: z.string().optional(),
  location: z.string().optional(),
  createdAt: z.union([z.date(), z.string()]).optional(),
});
export type UserProfileData = z.infer<typeof UserProfileSchema>;

export const ViaticoItemSchema = z.object({
  fechaSalida: z.union([z.date(), z.string()]).optional(),
  fechaRetorno: z.union([z.date(), z.string()]).optional(),
  origen: z.string().optional().default(''),
  destino: z.string().optional().default(''),
  transporteIntermunicipal: z.coerce.number().optional().default(0),
  transporteUrbano: z.coerce.number().optional().default(0),
  viaticoPernoctado: z.coerce.number().optional().default(0),
  viaticosSinPernoctar: z.coerce.number().optional().default(0),
  alimentacion: z.coerce.number().optional().default(0),
});
export type ViaticoItem = z.infer<typeof ViaticoItemSchema>;

export const ViaticosDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  fecha: z.union([z.date(), z.string()]).optional(),
  fechaCreacion: z.union([z.date(), z.string()]).optional(),
  
  nombreTrabajador: z.string().min(1, "El nombre del trabajador es requerido."),
  documentoIdentidad: z.string().min(1, "El documento es requerido."),
  cargo: z.string().min(1, "El cargo es requerido."),
  dependencia: z.string().min(1, "La dependencia es requerida."),
  nombreSuperior: z.string().min(1, "El nombre del superior es requerido."),
  cargoSuperior: z.string().min(1, "El cargo del superior es requerido."),
  ciudadMunicipio: z.string().min(1, "La ciudad/municipio es requerida."),
  regional: z.string().min(1, "La regional es requerida."),
  descripcion: z.string().min(10, "La descripción debe tener al menos 10 caracteres."),
  
  items: z.array(ViaticoItemSchema).min(1, "Debe haber al menos un tramo en el itinerario."),
  
  valorEnLetras: z.string().min(1, "El valor en letras es requerido."),
  
  firmaSolicitanteNombre: z.string().min(1, "El nombre del solicitante es requerido."),
  firmaSolicitanteFirma: z.string().optional().default(''),
  firmaAutorizaNombre: z.string().optional().default(''),
  firmaAutorizaFirma: z.string().optional().default(''),
  
  status: z.enum(['Pendiente', 'Aprobado', 'Rechazado', 'Pagado']).optional().default('Pendiente'),
  rejectionReason: z.string().optional(),
});
export type ViaticosData = z.infer<typeof ViaticosDataSchema>;

export const SatisfaccionMantenimientoSchema = z.object({
    id: z.string().optional(),
    actaId: z.string(),
    actaConsecutivo: z.string(),
    fechaCreacion: z.union([z.date(), z.string()]).optional(),
    resuelto: z.enum(['si', 'no', 'sin_respuesta']).default('sin_respuesta').refine(val => val !== 'sin_respuesta', { message: 'Por favor, seleccione una opción.' }),
    tiempoRespuesta: z.enum(['si', 'no', 'sin_respuesta']).default('sin_respuesta').refine(val => val !== 'sin_respuesta', { message: 'Por favor, seleccione una opción.' }),
    calidad: z.coerce.number().min(1, { message: 'Por favor, seleccione una calificación.' }).max(5),
    comentarios: z.string().optional().default(''),
});
export type SatisfaccionMantenimientoData = z.infer<typeof SatisfaccionMantenimientoSchema>;

export const MantenimientoProgramadoSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "El título es requerido."),
  date: z.date({ required_error: "La fecha es requerida." }),
  municipio: z.string().min(1, "El municipio es requerido."),
  status: z.enum(["Pendiente", "Realizado", "Cancelado", "Reprogramado"]).default("Pendiente"),
  observaciones: z.string().optional().default(""),
  createdAt: z.union([z.date(), z.string()]).optional(),
});
export type MantenimientoProgramadoData = z.infer<typeof MantenimientoProgramadoSchema>;

export const InformeTecnicoDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  fechaCreacion: z.union([z.date(), z.string()]).optional(),
  fechaInforme: z.union([z.date(), z.string()]).optional(),
  ciudad: z.string().min(1, "La ciudad es requerida."),
  documentoIdentidad: z.string().min(1, "El documento es requerido."),
  nombreTrabajador: z.string().min(1, "El nombre es requerido."),
  cargoTrabajador: z.string().min(1, "El cargo es requerido."),
  nombreAuxiliar: z.string().min(1, "El nombre del auxiliar es requerido."),
  oficinaTrabajo: z.string().min(1, "La oficina es requerida."),
  fechaEntregaEquipo: z.union([z.date(), z.string()]).optional(),
  tieneActa: z.enum(['si', 'no']).nullable().optional(),
  fechaHoraEvento: z.union([z.date(), z.string()]).optional(),
  horaEvento: z.string().optional(),
  lugarEvento: z.string().optional(),
  eventos: z.record(z.boolean()).optional(),
  otroEvento: z.string().optional(),
  descripcion: z.string().min(1, "La descripción es requerida."),
  partesAfectadas: z.record(z.boolean()).optional(),
  otraParteCual: z.string().optional(),
  diagnosticoTecnico: z.string().min(1, "El diagnóstico es requerido."),
  accionRecomendada: z.string().min(1, "La acción es requerida."),
  fotos: z.array(z.string()).optional().default([]),
  entregaNombre: z.string().optional(),
  entregaCargo: z.string().optional(),
  entregaFirma: z.string().optional(),
  recibeNombre: z.string().optional(),
  recibeCargo: z.string().optional(),
  recibeFirma: z.string().optional(),
});
export type InformeTecnicoData = z.infer<typeof InformeTecnicoDataSchema>;

export const TelepresenciaRoomEnum = [
    'SALA_TI', 'SALA_GERENCIA', 'SALA_MAGANGUE', 'SALA_EL_CARMEN', 'SALA_RONDA_REAL', 'SALA_CONCEPCION',
    'SALA_BARRANQUILLA', 'SALA_SANTA_MARTA', 'SALA_SINCELEJO', 'SALA_MONTERIA', 'OTRA', 'TODAS'
] as const;

export const TelepresenciaEventSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "El título es requerido."),
  observation: z.string().optional().default(''),
  start: z.date({ required_error: "La fecha y hora de inicio son requeridas." }),
  end: z.date({ required_error: "La fecha y hora de fin son requeridas." }),
  rooms: z.array(z.enum(TelepresenciaRoomEnum)).min(1, "Debe seleccionar al menos una sala."),
  user: z.string(),
  createdAt: z.union([z.date(), z.string()]).optional(),
}).refine(data => data.end > data.start, {
  message: "La hora de fin debe ser posterior a la hora de inicio.",
  path: ["end"],
});

export type TelepresenciaEventData = z.infer<typeof TelepresenciaEventSchema>;

export const UserCourseProgressSchema = z.object({
    completedLessons: z.array(z.string()).default([]),
});
export type UserCourseProgressData = z.infer<typeof UserCourseProgressSchema>;

const PrestamoDispositivoSchema = z.object({
  marca: z.string().optional().default(''),
  modelo: z.string().optional().default(''),
  serial: z.string().optional().default(''),
  placa: z.string().optional().default(''),
});

export const OtrosDispositivosEnum = [
  'discoExt', 'memoriaUsb', 'teclado', 'mouse', 'diadema', 'camaraWeb',
  'extension', 'pantalla', 'videobeam', 'convertidor', 'cargador', 'cables', 'bases', 'adaptador', 'otros'
] as const;

const OtrosDispositivosSchema = z.object({
  ...Object.fromEntries(OtrosDispositivosEnum.map(key => [key, z.boolean().default(false)])),
  cuales: z.string().optional().default(''),
  serial: z.string().optional().default(''),
}).default({});

export const EscenarioPrestamoEnum = [
    'reunionConferencia', 'pruebasSeleccion', 'danoRoboSiniestro', 'contingencia', 
    'eventosExternos', 'prestamosTerceros', 'capacitacion', 'otros', 'viajeComision'
] as const;

const EscenarioPrestamoSchema = z.object({
  ...Object.fromEntries(EscenarioPrestamoEnum.map(key => [key, z.boolean().default(false)]))
}).default({});

export const PrestamoEquipoDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  fechaSolicitud: z.union([z.date(), z.string()]).optional(),
  fechaCreacion: z.union([z.date(), z.string()]).optional(),
  fechaInicio: z.union([z.date(), z.string()]).optional(),
  fechaFin: z.union([z.date(), z.string()]).optional(),
  
  fechaPrestamo: z.union([z.date(), z.string()]).optional(),
  fechaDevolucion: z.union([z.date(), z.string()]).optional().nullable(),
  casoZonaTic: z.string().optional().default(''),

  usuarioSolicitante: z.string().optional().default(''),
  cargo: z.string().optional().default(''),
  usuarioResponsable: z.string().optional().default(''),
  area: z.string().optional().default(''),
  sede: z.string().optional().default(''),
  puesto: z.string().optional().default(''),
  piso: z.string().optional().default(''),
  tel: z.string().optional().default(''),
  ubicacion: z.string().optional().default(''),
  
  portatiles: z.array(PrestamoDispositivoSchema).optional().default([]),
  desktops: z.array(PrestamoDispositivoSchema).optional().default([]),
  impresoras: z.array(PrestamoDispositivoSchema).optional().default([]),
  escaneres: z.array(PrestamoDispositivoSchema).optional().default([]),
  
  otrosDispositivos: OtrosDispositivosSchema,
  escenarioPrestamo: EscenarioPrestamoSchema,
  
  justificacion: z.string().optional().default(''), // This was missing in the new structure
  equipos: z.array(z.object({ tipo: z.string(), cantidad: z.number(), accesorios: z.string().optional() })).optional().default([]), // Kept for some compatibility, but new structure is preferred
  
  observacionesPrestamo: z.string().optional().default(''),
  observacionesDevolucion: z.string().optional().default(''),
  observacionesEntrega: z.string().optional(), // New field for delivery
  
  datosFuncionario: z.object({
    entrega: z.object({
      nombre: z.string().optional().default(''),
      firma: z.string().optional().default(''),
    }).optional(),
    recibe: z.object({
      nombre: z.string().optional().default(''),
      firma: z.string().optional().default(''),
    }).optional(),
  }).optional(),

  status: z.enum(['Pendiente', 'Aprobado', 'Rechazado', 'Entregado', 'Devuelto']).default('Pendiente'),
  motivoRechazo: z.string().optional(),
  aprobadoPorNombre: z.string().optional(),
  aprobadoPorFirma: z.string().optional(),
  fechaAprobacion: z.union([z.date(), z.string()]).optional().nullable(),
  entregaFirma: z.string().optional(),
  equipoEntregadoSerial: z.string().optional(), // New field for delivery
  devueltoPorNombre: z.string().optional(),
  devueltoPorCedula: z.string().optional(),
  devolucionFirma: z.string().optional(),
  recibidoPorNombre: z.string().optional(),
  recibidoPorFirma: z.string().optional(),

}).refine(data => {
  if (data.fechaInicio && data.fechaFin) {
    return new Date(data.fechaFin) >= new Date(data.fechaInicio);
  }
  return true;
}, {
  message: "La fecha de fin no puede ser anterior a la fecha de inicio.",
  path: ["fechaFin"],
});

export type PrestamoEquipoData = z.infer<typeof PrestamoEquipoDataSchema>;
  
  
    

