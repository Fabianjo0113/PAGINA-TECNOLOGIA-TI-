import { z } from 'zod';

// Schema para Planta de Personal
export const PlantaPersonalSchema = z.object({
  id: z.string().optional(),
  identificacion: z.string().min(1, "La identificación es requerida."),
  nombres: z.string().min(1, "El nombre es requerido."),
  apellidos: z.string().min(1, "El apellido es requerido."),
  descripcion_cargo: z.string().optional().default(''),
  nombre_centro_costo: z.string().optional().default(''),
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
  observaciones: z.string().optional(),
});

export type StockMovementData = z.infer<typeof StockMovementSchema>;

export const equipoTipos = ["Portátil", "Escritorio", "Todo en uno", "Impresora", "Escaner", "Teléfono IP", "Monitor", "Otro"] as const;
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
  tipo: z.string().min(1, "El tipo de equipo es requerido."),
  marca: z.string().min(1, "La marca es requerida."),
  modelo: z.string().optional().default(''),
  serial: z.string().optional().default(''),
  placa: z.string().optional().default(''),
  nombreEquipo: z.string().min(1, "El nombre del equipo es requerido."),
  usuarioAsignado: z.string().min(1, "El usuario es requerido."),
  cedula: z.string().optional().default(''),
  regional: z.string().min(1, "La regional es requerida."),
  ubicacion: z.string().optional().default(''),
  area: z.string().optional().default(''),
  estado: z.string().min(1, "El estado es requerido."),
  fechaCompra: z.union([z.date(), z.string()]).optional().nullable(),
  fechaGarantia: z.union([z.date(), z.string()]).optional().nullable(),
  memoria: z.string().optional().default(''),
  sistemaOperativo: z.string().optional().default(''),
  processorType: z.string().optional().default(''),
  dispositivosAdicionales: z.array(DispositivoAdicionalSchema).optional().default([]),
  observaciones: z.string().optional().default(''),
  ultimoLogin: z.string().optional().default(''),
  ultimoArranque: z.string().optional().default(''),
  ultimoEscaneo: z.string().optional().default(''),
  fechaInstalacion: z.string().optional().default(''),
  notas: z.string().optional().default(''),
  ip: z.string().optional().default(''),
  createdAt: z.union([z.date(), z.string()]).optional(),
  responsable: z.string().optional(),
  cargo: z.string().optional(),
  // Fields for inventory products
  nombre: z.string().optional(),
  description: z.string().optional(),
  price: z.coerce.number().optional(),
  stock: z.coerce.number().int().optional(),
  category: z.string().optional(),
  condition: z.enum(['Nuevo', 'Reacondicionado']).optional(),
  imageUrls: z.array(z.string().url().or(z.literal(''))).optional(),
  codigo: z.string().optional(),
  servitag: z.string().optional(),
  numeroActivo: z.string().optional(),
  origen: z.enum(['Compra', 'Laboratorio', 'Otro']).optional(),
  precioCompra: z.coerce.number().optional(),
});
export type InventarioEquipoData = z.infer<typeof InventarioEquipoSchema>;


// Schema para Acta de Mantenimiento Preventivo (existente)
export const EquiposEnum = [
  "ESCRITORIO", "escritorio", 
  "PORTATIL", "portatil",
  "MONITOR", "monitor",
  "IMPRESORA", "impresora",
  "ESCANER", "escaner",
  "TELEFONO", "telefono",
  "SWITCH", "switch",
  "ATRIL_DIGITURNO", "atril_digiturno",
  "PANTALLA", "pantalla"
] as const;


export const EquipoItemSchema = z.object({
  tipo: z.string(), // Changed from enum to string to allow more flexibility
  modelo: z.string().trim().optional().default(''),
  serial: z.string().trim().optional().default(''),
  placa: z.string().trim().optional().default(''),
});


export const ComponentesEnum = ["Disco", "Memoria", "Teclado", "Mouse", "Base", "Adaptador", "Otros"] as const;
type ComponenteKey = typeof ComponentesEnum[number];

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
  "VALIDAR ANTIVIRUS (verificar en la consola DE ANTIVIRUS \"TABLA DE HOMOGENIZACION\" que se encuentre instalado - actualizado), no cumple desinstalar.",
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
        tasks.map(task => [sanitizeTaskKey(task), TaskItemSchema.default({ aplica: true, noAplica: false })])
    )
).default(Object.fromEntries(
    tasks.map(task => [sanitizeTaskKey(task), { aplica: true, noAplica: false }])
));

export const ActaDataSchema = z.object({
  id: z.string().optional().default(''),
  consecutivo: z.string().optional().default(''),
  status: z.enum(['Borrador', 'Finalizado']).optional().default('Borrador'),
  serials: z.array(z.string()).optional(),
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
  regional: z.string().optional().default(''),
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
  fecha: z.string().optional().default(''),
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
  formateoDiscoTipo: z.string().optional().default(''),

  softwareInstalado: z.array(SoftwareInstaladoItemSchema).optional().default([{ software: '', version: '' }, { software: '', version: '' }, { software: '', version: '' }]),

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
  price: z.coerce.number().nonnegative({ message: "El precio no puede ser negativo." }).default(0),
  stock: z.coerce.number().int().min(0, { message: "El stock no puede ser negativo." }),
  category: z.string().optional().default(''),
  condition: z.enum(['Nuevo', 'Reacondicionado']).default('Nuevo'),
  imageUrls: z.array(z.string().url({ message: "Debe ser una URL de imagen válida." }).or(z.literal(''))).optional().default([]),
  createdAt: z.union([z.date(), z.string()]).optional(),
  codigo: z.string().optional(),
  servitag: z.string().optional().default(''),
  numeroActivo: z.string().optional().default(''),
  origen: z.enum(['Compra', 'Laboratorio', 'Otro']).optional().default('Compra'),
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
  id: z.string().optional(),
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
  role: z.string().optional().default('usuario'),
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
  
  status: z.enum(['Pendiente', 'Aprobado por Líder', 'Rechazado', 'Pagado']).default('Pendiente'),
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

export const InventarioProductoFormSchema = z.object({
    nombre: z.string().min(1, "El nombre es requerido."),
    description: z.string().optional().default(''),
    categoria: z.string().optional().default(''),
    codigo: z.string().optional().default(''),
    stock: z.coerce.number().int().nonnegative("El stock no puede ser negativo.").default(0),
    servitag: z.string().optional().default(''),
    numeroActivo: z.string().optional().default(''),
    condition: z.enum(['Nuevo', 'Reacondicionado']).optional().default('Reacondicionado'),
    imageUrls: z.array(z.string().url({ message: "URL inválida" }).or(z.literal(''))).optional().default([]),
});
export type InventarioProductoFormValues = z.infer<typeof InventarioProductoFormSchema>;


export const InventarioProductoSchema = InventarioProductoFormSchema.extend({
    id: z.string().optional(),
    createdAt: z.union([z.date(), z.string()]).optional(),
    origen: z.enum(['Compra', 'Laboratorio', 'Otro']).optional().default('Compra'),
    precioCompra: z.coerce.number().nonnegative("El precio no puede ser negativo.").optional().default(0),
});
export type InventarioProductoData = z.infer<typeof InventarioProductoSchema>;

export const SupplierSchema = z.object({
  id: z.string(),
  nombre: z.string().min(1, 'El nombre es requerido'),
  nit: z.string().optional(),
  direccion: z.string().optional(),
  ciudad: z.string().optional(),
  telefono: z.string().optional(),
  email: z.string().email('Email inválido').optional(),
  contacto: z.string().optional(),
});
export type SupplierData = z.infer<typeof SupplierSchema>;

export const TutorialStepSchema = z.object({
  title: z.string().min(1, "El título del paso es requerido."),
  content: z.string().min(1, "El contenido del paso es requerido."),
  imageSrc: z.string().url("Debe ser una URL válida.").or(z.literal('')).optional(),
});

export const TutorialSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "El título del tutorial es requerido."),
  slug: z.string().min(1, "La URL (slug) es requerida.").regex(/^[a-z0-9-]+$/, "La URL solo puede contener letras minúsculas, números y guiones."),
  description: z.string().min(1, "La descripción es requerida."),
  steps: z.array(TutorialStepSchema).min(1, "El tutorial debe tener al menos un paso."),
  notes: z.string().optional().default(''),
  createdAt: z.union([z.date(), z.string()]).optional(),
});
export type TutorialData = z.infer<typeof TutorialSchema>;

export const UserCourseProgressSchema = z.object({
  userId: z.string(),
  completedLessons: z.array(z.string()),
});
export type UserCourseProgressData = z.infer<typeof UserCourseProgressSchema>;

export const PresentationSectionSchema = z.object({
  title: z.string().min(1, "El título de la sección es requerido."),
  content: z.string().min(1, "El contenido de la sección es requerido."),
});

export const PresentationSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "El título es requerido."),
  slug: z.string().min(1, "La URL (slug) es requerida."),
  description: z.string().min(1, "La descripción es requerida."),
  sections: z.array(PresentationSectionSchema).min(1, "Debe haber al menos una sección."),
  createdAt: z.union([z.date(), z.string()]).optional(),
});
export type PresentationData = z.infer<typeof PresentationSchema>;

export const RoleSchema = z.object({
  id: z.string().min(1, "ID is required"),
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  permissions: z.array(z.string()),
});
export type RoleData = z.infer<typeof RoleSchema>;

export const PermissionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
});
export type Permission = z.infer<typeof PermissionSchema>;

export const SedeDataSchema = z.object({
  id: z.string().optional(),
  regional: z.string().min(1, 'La regional es requerida.'),
  municipio: z.string().min(1, 'El municipio es requerido.'),
  direccion: z.string().optional(),
  telefono: z.string().optional(),
  celular: z.string().optional(),
  codigo: z.string().optional(),
});
export type SedeData = z.infer<typeof SedeDataSchema>;
    
```
- src/components/sede-form.tsx:
```tsx
"use client";

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { type SedeData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Loader2, Save } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { regionalData } from '@/lib/nomenclatura-data';
import { DialogFooter } from './ui/dialog';

const sedeFormSchema = z.object({
    regional: z.string().min(1, 'La regional es requerida.'),
    municipio: z.string().min(1, 'El municipio es requerido.'),
    direccion: z.string().optional(),
    telefono: z.string().optional(),
    celular: z.string().optional(),
    codigo: z.string().optional(),
});

type SedeFormValues = z.infer<typeof sedeFormSchema>;

interface SedeFormProps {
    sede: (SedeData & { id: string }) | null;
    onSave: (data: SedeData) => Promise<void>;
    onCancel: () => void;
    isSaving: boolean;
}

export function SedeForm({ sede, onSave, onCancel, isSaving }: SedeFormProps) {
    const form = useForm<SedeFormValues>({
        resolver: zodResolver(sedeFormSchema),
        defaultValues: {
            regional: '',
            municipio: '',
            direccion: '',
            telefono: '',
            celular: '',
            codigo: '',
            ...sede
        },
    });

    useEffect(() => {
        form.reset(sede || {
            regional: '',
            municipio: '',
            direccion: '',
            telefono: '',
            celular: '',
            codigo: '',
        });
    }, [sede, form]);

    const onSubmit = (data: SedeFormValues) => {
        onSave(data as SedeData);
    };

    const uniqueRegionales = [...new Set(regionalData.map(item => item.departamento))];

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="municipio" render={({ field }) => (
                        <FormItem><FormLabel>Municipio</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="regional" render={({ field }) => (
                        <FormItem><FormLabel>Regional</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger></FormControl>
                                <SelectContent>{uniqueRegionales.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                            </Select>
                        <FormMessage /></FormItem>
                    )} />
                </div>
                <FormField control={form.control} name="direccion" render={({ field }) => (
                    <FormItem><FormLabel>Dirección</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="telefono" render={({ field }) => (
                        <FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="celular" render={({ field }) => (
                        <FormItem><FormLabel>Celular</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                </div>
                 <FormField control={form.control} name="codigo" render={({ field }) => (
                    <FormItem><FormLabel>Código</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
                    <Button type="submit" disabled={isSaving}>
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        Guardar
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
}
```
- src/app/admin/sedes/page.tsx:
```tsx
"use client";

import { useState, useMemo, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Edit, Trash2, PlusCircle, Search, Loader2, ArrowUp, ArrowDown, FileDown } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { type SedeData, saveSede, getSedes, deleteSede, seedSedesFromViaticosData } from '@/lib/actions';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { SedeForm } from '@/components/sede-form';
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

type SortConfig = {
    key: keyof Omit<SedeData, 'id'>;
    direction: 'ascending' | 'descending';
} | null;

export default function GestionSedesPage() {
    const [sedes, setSedes] = useState<(SedeData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState<SortConfig>(null);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [editingSede, setEditingSede] = useState<(SedeData & { id: string }) | null>(null);
    const [sedeToDelete, setSedeToDelete] = useState<(SedeData & { id: string }) | null>(null);
    const { toast } = useToast();

    const fetchSedes = useCallback(async () => {
        setLoading(true);
        const data = await getSedes();
        if (data.length === 0) {
            const seedResult = await seedSedesFromViaticosData();
            if (seedResult?.success) {
                toast({ title: "Base de Datos de Sedes Inicializada", description: seedResult.message });
                const newData = await getSedes();
                setSedes(newData);
            } else if (seedResult) {
                 toast({ title: "Error", description: seedResult.message, variant: 'destructive' });
            }
        } else {
            setSedes(data);
        }
        setLoading(false);
    }, [toast]);

    useEffect(() => {
        fetchSedes();
    }, [fetchSedes]);

    const sortedAndFilteredSedes = useMemo(() => {
        let sortableItems = [...sedes];

        if (searchTerm) {
            const lowercasedTerm = searchTerm.toLowerCase();
            sortableItems = sortableItems.filter(s =>
                s.regional.toLowerCase().includes(lowercasedTerm) ||
                s.municipio.toLowerCase().includes(lowercasedTerm)
            );
        }

        if (sortConfig !== null && sortConfig.key !== 'celular' && sortConfig.key !== 'direccion' && sortConfig.key !== 'telefono' && sortConfig.key !== 'codigo') {
            sortableItems.sort((a, b) => {
                const aValue = a[sortConfig.key] || '';
                const bValue = b[sortConfig.key] || '';
                if (aValue < bValue) {
                    return sortConfig.direction === 'ascending' ? -1 : 1;
                }
                if (aValue > bValue) {
                    return sortConfig.direction === 'ascending' ? 1 : -1;
                }
                return 0;
            });
        }
        return sortableItems;
    }, [sedes, searchTerm, sortConfig]);
    
    const requestSort = (key: keyof Omit<SedeData, 'id'>) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const getSortIcon = (key: keyof Omit<SedeData, 'id'>) => {
        if (!sortConfig || sortConfig.key !== key) {
            return null;
        }
        return sortConfig.direction === 'ascending' ? <ArrowUp className="ml-2 h-4 w-4" /> : <ArrowDown className="ml-2 h-4 w-4" />;
    };

    const handleSave = async (data: SedeData) => {
        setIsSaving(true);
        const result = await saveSede(data, editingSede?.id);
        setIsSaving(false);

        if (result.success) {
            toast({ title: `Sede ${editingSede ? 'Actualizada' : 'Creada'}`, description: `La sede "${data.municipio}" ha sido guardada.` });
            handleCloseForm();
            fetchSedes();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo guardar la sede.", variant: "destructive" });
        }
    };

    const handleDelete = async () => {
        if (!sedeToDelete) return;
        const result = await deleteSede(sedeToDelete.id);
        if (result.success) {
            toast({ title: "Sede Eliminada", description: `La sede "${sedeToDelete.municipio}" ha sido eliminada.` });
            setSedeToDelete(null);
            fetchSedes();
        } else {
            toast({ title: "Error", description: result.error || "No se pudo eliminar la sede.", variant: "destructive" });
        }
    };

    const handleOpenForm = (sede: (SedeData & { id: string }) | null = null) => {
        setEditingSede(sede);
        setIsFormOpen(true);
    };

    const handleCloseForm = () => {
        setEditingSede(null);
        setIsFormOpen(false);
    };

    const handleExport = () => {
        const dataToExport = sortedAndFilteredSedes.map(s => ({
            Municipio: s.municipio,
            Regional: s.regional,
            Direccion: s.direccion || '',
            Telefono: s.telefono || '',
            Celular: s.celular || '',
            Codigo: s.codigo || ''
        }));

        const csv = Papa.unparse(dataToExport);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        saveAs(blob, "sedes.csv");
        toast({ title: "Exportación Completa", description: "La lista de sedes ha sido exportada a un archivo CSV." });
    };

    return (
        <TooltipProvider>
            <div className="w-full space-y-6">
                 <div className="relative">
                    <PageHeader
                        title="Gestión de Sedes"
                        description="Administra todas las oficinas y sedes de la organización."
                    />
                    <div className="absolute top-1/2 right-6 -translate-y-1/2 flex items-center gap-2">
                        <div className="relative w-full max-w-sm hidden sm:block">
                             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Buscar por regional o municipio..."
                                className="pl-10 h-10"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <Button variant="outline" onClick={handleExport} className="h-10">
                            <FileDown className="mr-2 h-4 w-4"/>
                            Exportar
                        </Button>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button className="h-12 w-12 rounded-full" onClick={() => handleOpenForm()}>
                                    <PlusCircle className="h-6 w-6" />
                                    <span className="sr-only">Agregar Sede</span>
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Agregar Sede</p>
                            </TooltipContent>
                        </Tooltip>
                    </div>
                </div>
                 <div className="relative w-full sm:hidden">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Buscar..."
                        className="pl-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>


                <Card>
                    <CardContent className="pt-6">
                        {loading ? (
                            <div className="flex justify-center items-center h-48">
                                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            </div>
                        ) : (
                           <div className="overflow-auto max-h-[60vh] border rounded-lg">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>
                                                <Button variant="ghost" onClick={() => requestSort('municipio')}>
                                                    Municipio {getSortIcon('municipio')}
                                                </Button>
                                            </TableHead>
                                            <TableHead>
                                                <Button variant="ghost" onClick={() => requestSort('regional')}>
                                                    Regional {getSortIcon('regional')}
                                                </Button>
                                            </TableHead>
                                            <TableHead>Dirección</TableHead>
                                            <TableHead>Teléfono</TableHead>
                                            <TableHead>Celular</TableHead>
                                            <TableHead className="text-right">Acciones</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {sortedAndFilteredSedes.length > 0 ? sortedAndFilteredSedes.map(sede => (
                                            <TableRow key={sede.id}>
                                                <TableCell className="font-medium uppercase">{sede.municipio}</TableCell>
                                                <TableCell className="uppercase">{sede.regional}</TableCell>
                                                <TableCell>{sede.direccion || 'N/A'}</TableCell>
                                                <TableCell>{sede.telefono || 'N/A'}</TableCell>
                                                <TableCell>{sede.celular || 'N/A'}</TableCell>
                                                <TableCell className="text-right">
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent>
                                                            <DropdownMenuItem onClick={() => handleOpenForm(sede)}>
                                                                <Edit className="mr-2 h-4 w-4" /> Editar
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10" onClick={() => setSedeToDelete(sede)}>
                                                                <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </TableCell>
                                            </TableRow>
                                        )) : (
                                            <TableRow>
                                                <TableCell colSpan={6} className="text-center h-24">No se encontraron sedes.</TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                           </div>
                        )}
                    </CardContent>
                    <CardFooter>
                        <div className="text-xs text-muted-foreground">
                            Mostrando <strong>{sortedAndFilteredSedes.length}</strong> de <strong>{sedes.length}</strong> sedes.
                        </div>
                    </CardFooter>
                </Card>

                <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingSede ? 'Editar Sede' : 'Agregar Nueva Sede'}</DialogTitle>
                            <DialogDescription>Complete la información de la sede.</DialogDescription>
                        </DialogHeader>
                        <SedeForm
                            sede={editingSede}
                            onSave={handleSave}
                            onCancel={handleCloseForm}
                            isSaving={isSaving}
                        />
                    </DialogContent>
                </Dialog>

                <AlertDialog open={!!sedeToDelete} onOpenChange={(open) => !open && setSedeToDelete(null)}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta acción eliminará permanentemente la sede <strong>{sedeToDelete?.municipio}</strong>.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                                Confirmar Eliminación
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </TooltipProvider>
    );
}
```