import { z } from 'zod';

// Schema para Planta de Personal
export const PlantaPersonalSchema = z.object({
  id: z.string().optional(),
  identificacion: z.string().min(1, "La identificación es requerida."),
  nombres: z.string().min(1, "El nombre es requerido."),
  apellidos: z.string().min(1, "El apellido es requerido."),
  tipoContrato: z.string().optional().default(''),
  fechaContrato: z.union([z.date(), z.string()]).optional(),
  fechaVencimiento: z.union([z.date(), z.string()]).optional(),
  descripcionCargo: z.string().optional().default(''),
  cargo: z.string().optional().default(''),
  centroCosto: z.string().optional().default(''),
  nombreCentroCosto: z.string().optional().default(''),
  correo: z.string().email({ message: "Correo inválido." }).optional().or(z.literal('')),
  createdAt: z.union([z.date(), z.string()]).optional(),
});
export type PlantaPersonalData = z.infer<typeof PlantaPersonalSchema>;

export const DestinationEnum = z.enum(["pivijay", "cienaga", "el banco", "plato", "tenerife", "santa marta"]);
export type Destination = z.infer<typeof DestinationEnum>;

export const SantaMartaAreaEnum = z.enum(["atencion al usuario", "revisoria de factura", "administrativa"]);
export type SantaMartaArea = z.infer<typeof SantaMartaAreaEnum>;

export const StockMovementSchema = z.object({
  id: z.string(),
  productId: z.string(),
  type: z.enum(['in', 'out']),
  quantity: z.number(),
  date: z.string(), // ISO string
  supplier: z.string().optional(),
  destination: DestinationEnum.optional(),
  area: SantaMartaAreaEnum.optional(),
  precioCompra: z.number().optional(),
  numeroFactura: z.string().optional(),
});

export type StockMovementData = z.infer<typeof StockMovementSchema>;

export const equipoTipos = ["Portátil", "Desktop", "Todo en uno", "Impresora", "Escaner", "Teléfono IP", "Monitor", "Otro"] as const;
export const equipoMarcas = ["HP", "Lenovo", "Dell", "Asus", "Acer", "Apple", "Microsoft", "Epson", "Kyocera", "3nstar", "Otro"] as const;
export const equipoEstados = ["Activo", "En bodega", "En reparación", "Baja"] as const;
export const sistemaOperativoOptions = ["Windows 10 Pro", "Windows 11 Pro", "macOS", "Linux", "No aplica", "Otro"] as const;
export const processorOptions = ["Intel Core i3", "Intel Core i5", "Intel Core i7", "Intel Core i9", "AMD Ryzen 3", "AMD Ryzen 5", "AMD Ryzen 7", "AMD Ryzen 9", "Otro"] as const;
export const memoryOptions = ["4GB", "8GB", "16GB", "32GB", "64GB", "Otro"] as const;

export const DispositivoAdicionalSchema = z.object({
  tipo: z.string().optional().default(''),
  marca: z.string().optional().default(''),
  modelo: z.string().optional().default(''),
  serial: z.string().optional().default(''),
  placa: z.string().optional().default(''),
});
export type DispositivoAdicionalData = z.infer<typeof DispositivoAdicionalSchema>;


export const InventarioEquipoSchema = z.object({
  id: z.string().optional(),
  // Main device info
  tipo: z.string().min(1, "El tipo de equipo es requerido."),
  marca: z.string().min(1, "La marca es requerida."),
  modelo: z.string().optional().default(''),
  serial: z.string().optional().default(''),
  placa: z.string().optional().default(''),
  nombreEquipo: z.string().min(1, "El nombre del equipo es requerido."),
  
  // Assignment Info
  usuarioAsignado: z.string().min(1, "El usuario es requerido."),
  cedula: z.string().optional().default(''),
  regional: z.string().min(1, "La regional es requerida."),
  ubicacion: z.string().optional().default(''),
  area: z.string().optional().default(''),
  
  // Status and Specs
  estado: z.string().min(1, "El estado es requerido."),
  fechaCompra: z.union([z.date(), z.string()]).optional().nullable(),
  fechaGarantia: z.union([z.date(), z.string()]).optional().nullable(),
  memoria: z.string().optional().default(''),
  sistemaOperativo: z.string().optional().default(''),
  processorType: z.string().optional().default(''),

  // Additional Devices
  dispositivosAdicionales: z.array(DispositivoAdicionalSchema).optional().default([]),

  // Other info
  observaciones: z.string().optional().default(''),
  ultimoLogin: z.string().optional().default(''),
  ultimoArranque: z.string().optional().default(''),
  ultimoEscaneo: z.string().optional().default(''),
  fechaInstalacion: z.string().optional().default(''),
  notas: z.string().optional().default(''),
  ip: z.string().optional().default(''),
  
  createdAt: z.union([z.date(), z.string()]).optional(),
});
export type InventarioEquipoData = z.infer<typeof InventarioEquipoSchema>;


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
  id: z.string().optional().default(''),
  consecutivo: z.string().optional().default(''), // Added by the server during saveActa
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
  
  firmaRecibiNombre: z.string().optional().default(''), 
  firmaRecibiFirma: z.string().optional().default(""), 
  firmaEntregaNombre: z.string().optional().default(''),
  firmaEntregaFirma: z.string().optional().default(""),
  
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
  id: z.string().optional().default(''),
  consecutivo: z.string().optional().default(''),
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
  id: z.string().optional().default(''),
  consecutivo: z.string().optional().default(''),
  fechaCreacion: z.union([z.date(), z.string()]).optional(),
  fechaSolicitud: z.union([z.date(), z.string()]).optional().default(() => new Date().toISOString()),
  origen: z.string().trim().min(1, { message: 'El origen es requerido.' }).default(''),
  destino: z.string().trim().min(1, { message: 'El destino es requerido.' }).default(''),
  tiposItems: z.object({
    equipos: z.boolean().optional().default(false),
    facturas: z.boolean().optional().default(false),
    otros: z.boolean().optional().default(false),
  }).default({ equipos: false, facturas: false, otros: false }),
  elementos: z.array(ItemRemisionSchema).min(1, { message: "Debe haber al menos un elemento en la remisión." }).default([{ serial: '', cantidad: 1, descripcion: '' }]),
  observaciones: z.string().trim().optional().default(''),
  estado: z.enum(['Pendiente', 'Recibido']).default('Pendiente'),
  entregaNombre: z.string().trim().optional().default(''),
  entregaCC: z.string().trim().optional().default(''),
  entregaFirma: z.string().trim().optional().default(''),
  recibeNombre: z.string().trim().optional().default(''),
  recibeCC: z.string().trim().optional().default(''),
  recibeFirma: z.string().trim().optional().default(''),
});
export type RemisionData = z.infer<typeof RemisionDataSchema>;

export const ProductSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(3, { message: "El nombre debe tener al menos 3 caracteres." }),
  description: z.string().min(10, { message: "La descripción debe tener al menos 10 caracteres." }),
  price: z.coerce.number().positive({ message: "El precio debe ser un número positivo." }),
  stock: z.coerce.number().int().min(0, { message: "El stock no puede ser negativo." }),
  category: z.string().optional().default(''),
  condition: z.enum(['Nuevo', 'Reacondicionado']).default('Nuevo'),
  imageUrls: z.array(z.string().url({ message: "Debe ser una URL de imagen válida." })).optional().default([]),
  codigo: z.string().optional(),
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

export const UserProfileSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  displayName: z.string().optional().default(''),
  photoURL: z.string().url().or(z.literal('')).optional().nullable(),
  firstName: z.string().optional().default(''),
  lastName: z.string().optional().default(''),
  cargo: z.string().optional().default(''),
  regional: z.string().optional().default(''),
  phoneNumber: z.string().optional().default(''),
  location: z.string().optional().default(''),
  createdAt: z.union([z.date(), z.string()]).optional(),
  documentoIdentidad: z.string().optional().default(''),
  dependencia: z.string().optional().default(''),
  nombreSuperior: z.string().optional().default(''),
  cargoSuperior: z.string().optional().default(''),
});
export type UserProfileData = z.infer<typeof UserProfileSchema>;

export const ViaticoItemSchema = z.object({
  fechaSalida: z.union([z.date(), z.string()]).nullable(),
  fechaRetorno: z.union([z.date(), z.string()]).nullable(),
  origen: z.string().optional().default(''),
  destino: z.string().optional().default(''),
  transporteIntermunicipal: z.coerce.number().optional().default(0),
  transporteUrbano: z.coerce.number().optional().default(0),
  viaticoPernoctado: z.coerce.number().optional().default(0),
  viaticosSinPernotar: z.coerce.number().optional().default(0),
  alimentacion: z.coerce.number().optional().default(0),
});
export type ViaticoItem = z.infer<typeof ViaticoItemSchema>;

export const ViaticosDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional().default(''),
  fecha: z.union([z.date(), z.string()]),
  fechaCreacion: z.union([z.date(), z.string()]).optional(),
  
  nombreTrabajador: z.string().min(1, "El nombre del trabajador es requerido.").default(''),
  documentoIdentidad: z.string().min(1, "El documento es requerido.").default(''),
  cargo: z.string().min(1, "El cargo es requerido.").default(''),
  dependencia: z.string().min(1, "La dependencia es requerida.").default(''),
  nombreSuperior: z.string().min(1, "El nombre del superior es requerido.").default(''),
  cargoSuperior: z.string().min(1, "El cargo del superior es requerido.").default(''),
  ciudadMunicipio: z.string().min(1, "La ciudad/municipio es requerida.").default(''),
  regional: z.string().min(1, "La regional es requerida.").default(''),
  descripcion: z.string().min(10, "La descripción debe tener al menos 10 caracteres.").default(''),
  
  items: z.array(ViaticoItemSchema).min(1, "Debe haber al menos un tramo en el itinerario."),
  
  valorEnLetras: z.string().min(1, "El valor en letras es requerido.").default(''),
  
  firmaSolicitanteNombre: z.string().min(1, "El nombre del solicitante es requerido.").default(''),
  firmaSolicitanteFirma: z.string().optional().default(''),
  firmaAutorizaNombre: z.string().optional().default(''),
  firmaAutorizaFirma: z.string().optional().default(''),
  
  status: z.enum(['Pendiente', 'Aprobado', 'Rechazado', 'Pagado']).default('Pendiente'),
  rejectionReason: z.string().optional().default(''),
});
export type ViaticosData = z.infer<typeof ViaticosDataSchema>;

export const SatisfaccionMantenimientoSchema = z.object({
    id: z.string().optional().default(''),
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
  id: z.string().optional().default(''),
  title: z.string().min(1, "El título es requerido."),
  date: z.date({ required_error: "La fecha es requerida." }),
  municipio: z.string().min(1, "El municipio es requerido."),
  status: z.enum(["Pendiente", "Realizado", "Cancelado", "Reprogramado"]).default("Pendiente"),
  observaciones: z.string().optional().default(""),
  createdAt: z.union([z.date(), z.string()]).optional(),
});
export type MantenimientoProgramadoData = z.infer<typeof MantenimientoProgramadoSchema>;

export const InformeTecnicoDataSchema = z.object({
  id: z.string().optional().default(''),
  consecutivo: z.string().optional().default(''),
  fechaCreacion: z.union([z.date(), z.string()]).optional(),
  fechaInforme: z.union([z.date(), z.string()]).optional(),
  ciudad: z.string().min(1, "La ciudad es requerida.").default(''),
  documentoIdentidad: z.string().min(1, "El documento es requerido.").default(''),
  nombreTrabajador: z.string().min(1, "El nombre es requerido.").default(''),
  cargoTrabajador: z.string().min(1, "El cargo es requerido.").default(''),
  nombreAuxiliar: z.string().min(1, "El nombre del auxiliar es requerido.").default('FABIAN JOSE CARBAL GONZALEZ'),
  oficinaTrabajo: z.string().min(1, "La oficina es requerida.").default(''),
  fechaEntregaEquipo: z.union([z.date(), z.string()]).optional(),
  tieneActa: z.enum(['si', 'no']).nullable().optional(),
  fechaHoraEvento: z.union([z.date(), z.string()]).optional(),
  horaEvento: z.string().optional().default(''),
  lugarEvento: z.string().optional().default(''),
  eventos: z.record(z.boolean()).optional(),
  otroEvento: z.string().optional().default(''),
  descripcion: z.string().min(1, "La descripción es requerida.").default(''),
  partesAfectadas: z.record(z.boolean()).optional(),
  otraParteCual: z.string().optional().default(''),
  diagnosticoTecnico: z.string().min(1, "El diagnóstico es requerido.").default(''),
  accionRecomendada: z.string().min(1, "La acción es requerida.").default(''),
  fotos: z.array(z.string()).optional().default([]),
  entregaNombre: z.string().optional().default(''),
  entregaCargo: z.string().optional().default(''),
  entregaFirma: z.string().optional().default(''),
  recibeNombre: z.string().optional().default(''),
  recibeCargo: z.string().optional().default(''),
  recibeFirma: z.string().optional().default(''),
});
export type InformeTecnicoData = z.infer<typeof InformeTecnicoDataSchema>;

export const TelepresenciaRoomEnum = [
    'SALA_TI', 'SALA_GERENCIA', 'SALA_MAGANGUE', 'SALA_EL_CARMEN', 'SALA_RONDA_REAL', 'SALA_CONCEPCION',
    'SALA_BARRANQUILLA', 'SALA_SANTA_MARTA', 'SALA_SINCELEJO', 'SALA_MONTERIA', 'OTRA', 'TODAS'
] as const;

export const TelepresenciaEventSchema = z.object({
  id: z.string().optional().default(''),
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

const EquipoPrestamoSolicitadoSchema = z.object({ 
  tipo: z.string(), 
  selected: z.boolean(),
  cantidad: z.coerce.number().min(1).default(1),
  accesorios: z.string().optional().default(''),
});

const EquipoEntregadoSchema = z.object({
    tipo: z.string(),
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
  id: z.string().optional().default(''),
  consecutivo: z.string().optional().default(''),
  fechaSolicitud: z.union([z.date(), z.string(), z.null()]).optional(),
  fechaCreacion: z.union([z.date(), z.string(), z.null()]).optional(),
  fechaInicio: z.union([z.date(), z.string(), z.null()]).optional(),
  fechaFin: z.union([z.date(), z.string(), z.null()]).optional(),
  
  fechaPrestamo: z.union([z.date(), z.string(), z.null()]).optional(),
  fechaDevolucion: z.union([z.date(), z.string()]).optional().nullable(),
  casoZonaTic: z.string().optional().default(''),

  usuarioSolicitante: z.string().optional().default(''),
  cargo: z.string().optional().default(''),
  usuarioResponsable: z.string().optional().default(''),
  area: z.string().optional().default(''),
  sede: z.string().optional().default(''),
  regional: z.string().optional().default(''),
  puesto: z.string().optional().default(''),
  piso: z.string().optional().default(''),
  tel: z.string().optional().default(''),
  
  equipos: z.array(EquipoPrestamoSolicitadoSchema).default([]),
  
  otrosDispositivos: OtrosDispositivosSchema,
  escenarioPrestamo: EscenarioPrestamoSchema,
  
  justificacion: z.string().optional().default(''),
  
  observacionesPrestamo: z.string().optional().default(''),
  observacionesDevolucion: z.string().optional().default(''),
  observacionesEntrega: z.string().optional().default(''),
  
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
  motivoRechazo: z.string().optional().default(''),
  aprobadoPorNombre: z.string().optional().default(''),
  aprobadoPorFirma: z.string().optional().default(''),
  fechaAprobacion: z.union([z.date(), z.string(), z.null()]).optional(),
  
  entregaFirma: z.string().optional().default(''),
  equiposEntregados: z.array(EquipoEntregadoSchema).optional(),
  
  devueltoPorNombre: z.string().optional().default(''),
  devueltoPorCedula: z.string().optional().default(''),
  devolucionFirma: z.string().optional().default(''),
  recibidoPorNombre: z.string().optional().default(''),
  recibidoPorFirma: z.string().optional().default(''),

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

export const EncuestaPreguntaSchema = z.object({
  id: z.string().optional(),
  texto: z.string().min(1, 'El texto es requerido.'),
  aplicativo: z.string().optional().default(''),
  categoria: z.enum(['Servicio', 'Aplicativo', 'Infraestructura']).default('Servicio'),
  semestre: z.string().min(1, 'El semestre es requerido.'),
  activa: z.boolean().default(true),
  createdAt: z.union([z.date(), z.string()]).optional(),
});
export type EncuestaPreguntaData = z.infer<typeof EncuestaPreguntaSchema>;
    

    

```
  </change>
  <change>
    <file>src/lib/nav-config.ts</file>
    <content><![CDATA[import {
    Home, FileText, FilePlus, List, PackageOpen, Wrench, Package, Truck, KeyRound, User as UserIcon, Users, Settings, Bell, ShoppingCart, Store, ClipboardCheck, Plane, LayoutDashboard, Briefcase, Wand2, Video, Presentation, Calendar, PackageCheck, Bot, BookOpen, BarChart, FileDiff, MessageSquare, ListPlus, Phone, ArrowRight, ArrowLeft, FileStack, FileBarChart, Archive, LandPlot
} from 'lucide-react';

export const navConfig = [
    {
        href: '/',
        label: 'Inicio',
        icon: Home,
    },
    {
        label: 'Gestión y Soporte',
        icon: Wrench,
        subItems: [
            {
                label: 'Actas',
                icon: FileText,
                subItems: [
                    { href: '/actas', label: 'Mantenimientos', icon: List },
                    { href: '/entrega-retiro-equipos', label: 'Acta Entrega/Retiro', icon: PackageOpen },
                    { href: '/actas-entrega-retiro/historial', label: 'Historial Entregas', icon: List },
                    { href: '/gestion-actas/informe-tecnico', label: 'Crear Informe Técnico', icon: FilePlus },
                    { href: '/gestion-actas/informe-tecnico/historial', label: 'Historial Informes', icon: List },
                ]
            },
            {
                label: 'Remisiones',
                icon: Truck,
                subItems: [
                    { href: '/remisiones', label: 'Crear Remisión', icon: FilePlus },
                    { href: '/remisiones/historial', label: 'Consultar Historial', icon: List },
                    { href: '/remisiones/gestion', label: 'Gestión de Remisiones', icon: Wrench },
                ]
            },
            {
                label: 'Viáticos',
                icon: Plane,
                subItems: [
                    { href: '/financiera', label: 'Nuevo Viático', icon: FilePlus },
                    { href: '/financiera/viaticos/gestion', label: 'Gestión de Viáticos', icon: Wrench },
                    { href: '/financiera/viaticos/historial', label: 'Historial de Viáticos', icon: List },
                    { href: '/financiera/tabla-viaticos', label: 'Tabla de Viáticos', icon: ClipboardCheck },
                ]
            },
            {
                label: 'Préstamo de Equipos',
                icon: Package,
                subItems: [
                    { href: '/solicitud-prestamo', label: 'Nueva Solicitud', icon: FilePlus },
                    { href: '/prestamos/calendario', label: 'Calendario de Préstamos', icon: Calendar },
                    { href: '/prestamos/historial', label: 'Historial de Préstamos', icon: List },
                    { href: '/prestamos/entregas', label: 'Gestión de Entregas', icon: PackageCheck },
                ]
            },
        ]
    },
    {
        label: 'Activos y Adquisiciones',
        icon: Archive,
        subItems: [
            {
                label: 'Inventario TI',
                icon: Briefcase,
                subItems: [
                    { href: '/inventario', label: 'Inventario General', icon: List },
                    { href: '/mantenimiento/cronograma', label: 'Programación Mant.', icon: Calendar },
                ]
            },
            {
                label: 'e-lab Tienda',
                icon: ShoppingCart,
                subItems: [
                    { href: '/elab', label: 'Tienda Virtual', icon: Store },
                    { href: '/admin/elab/products', label: 'Gestión de Productos', icon: Wrench },
                    { href: '/admin/elab/orders', label: 'Historial de Pedidos', icon: List },
                    { href: '/admin/elab/reports', label: 'Informes de Ventas', icon: BarChart },
                    { href: '/inventario-admin/entradas', label: 'Registrar Compra', icon: ShoppingCart },
                    { href: '/inventario-admin/salidas', label: 'Salida de Repuestos', icon: ArrowLeft },
                    { href: '/inventario-admin/stock', label: 'Stock Final', icon: FileStack },
                    { href: '/inventario-admin/informes', label: 'Informes de Inventario', icon: FileBarChart },
                ]
            },
        ]
    },
     {
        label: 'Capacitación y Conocimiento',
        icon: BookOpen,
        subItems: [
            { href: '/curso-induccion', label: 'Curso de Inducción', icon: BookOpen },
            { href: '/tutoriales', label: 'Tutoriales', icon: Video },
            { href: '/knowledge-base', label: 'Soporte con IA', icon: Bot },
            { href: '/documentacion', label: 'Documentación Técnica', icon: FileText },
            { href: '/presentacion', label: 'Presentaciones', icon: Presentation },
        ]
    },
    {
        label: 'Administración',
        icon: Settings,
        subItems: [
            { href: '/dashboard', label: 'Dashboard y Reportes', icon: LayoutDashboard },
            {
                label: 'Encuestas',
                icon: ClipboardCheck,
                subItems: [
                    { href: '/satisfaccion', label: 'Encuesta', icon: FilePlus },
                    { href: '/admin/reportes/encuestas-satisfaccion', label: 'Resultados', icon: BarChart },
                    { href: '/satisfaccion/administracion', label: 'Admin. Encuestas', icon: Settings },
                ]
            },
            {
                label: 'Gestión de Personal',
                icon: Users,
                subItems: [
                    { href: '/admin/users', label: 'Usuarios del Portal', icon: Users },
                    { href: '/admin/planta-personal', label: 'Planta de Personal', icon: Briefcase },
                    { href: '/admin/lider-proceso', label: 'Líder de Proceso', icon: UserIcon },
                ]
            },
            {
                label: 'Utilidades',
                icon: Wand2,
                subItems: [
                    { href: '/utilidades/telepresencia', label: 'Agenda Telepresencia', icon: Video },
                    { href: '/directorio-interno', label: 'Directorio Interno', icon: Phone },
                    { href: '/utilidades/generador-nomenclatura', label: 'Generador Nomenclatura', icon: Wand2 },
                    { href: '/utilidades/nomenclatura', label: 'Ver Nomenclatura', icon: BookOpen },
                ]
            },
        ]
    }
];