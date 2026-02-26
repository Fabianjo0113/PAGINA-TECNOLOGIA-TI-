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

export const equipoTipos = ["LAPTOP", "ESCRITORIO", "TODO EN UNO", "IMPRESORA", "ESCANER", "TELEFONO IP", "MONITOR", "ROUTER", "SWITCH", "FIREWALL", "ACCESS POINT", "OTRO"] as const;
export const equipoMarcas = ["HP", "Lenovo", "Dell", "Asus", "Acer", "Apple", "Microsoft", "Epson", "Kyocera", "3nstar", "Otro"] as const;
export const equipoEstados = ["Activo", "Asignado", "En Bodega", "En Tránsito", "En Diagnóstico", "En Reparación", "De Baja", "Hurtado"] as const;
export const sistemaOperativoOptions = ["Windows 10 Pro", "Windows 11 Pro", "macOS", "Linux", "No aplica", "Otro"] as const;
export const processorOptions = ["Intel Core i3", "Intel Core i5", "Intel Core i7", "Intel Core i9", "AMD Ryzen 3", "AMD Ryzen 5", "AMD Ryzen 7", "AMD Ryzen 9", "Otro"] as const;
export const memoryOptions = ["4GB", "8GB", "16GB", "32GB", "64GB", "Otro"] as const;

export const DispositivoAdicionalSchema = z.object({
  tipo: z.string().optional().default(''),
  marca: z.string().optional().default(''),
  modelo: z.string().trim().optional().default(''),
  serial: z.string().trim().optional().default(''),
  placa: z.string().trim().optional().default(''),
});
export type DispositivoAdicionalData = z.infer<typeof DispositivoAdicionalSchema>;

const InventarioEquipoObjectSchema = z.object({
  id: z.string().optional(),
  padreId: z.string().optional().nullable().default(null),
  tipo: z.string().optional().default(''),
  marca: z.string().optional().default(''),
  modelo: z.string().trim().optional().default(''),
  serial: z.string().trim().optional().default(''),
  placa: z.string().trim().optional().default(''),
  nombreEquipo: z.string().optional().default(''),
  nombre: z.string().optional(),
  usuarioAsignado: z.string().optional().default(''),
  cedula: z.string().optional().default(''),
  regional: z.string().optional().default(''),
  ubicacion: z.string().optional().default(''),
  area: z.string().optional().default(''),
  estado: z.string().optional().default(''),
  fechaCompra: z.union([z.date(), z.string()]).optional().nullable(),
  fechaGarantia: z.union([z.date(), z.string()]).optional().nullable(),
  memoria: z.string().optional().default(''),
  discoDuro: z.string().optional().default(''),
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
  macAddress: z.string().optional().default(''),
  activoFijo: z.string().optional().default(''),
  createdAt: z.union([z.date(), z.string()]).optional(),
  responsable: z.string().optional(),
  cargo: z.string().optional(),
  // Fields for inventory products
  description: z.string().optional(),
  price: z.coerce.number().optional(),
  stock: z.coerce.number().int().optional(),
  category: z.string().optional(),
  condition: z.enum(['Nuevo', 'Reacondicionado']).optional(),
  imageUrls: z.array(z.string().url().or(z.literal(''))).optional(),
  codigo: z.string().optional(),
  servitag: z.string().optional().default(''),
  numeroActivo: z.string().optional().default(''),
  origen: z.enum(['Compra', 'Laboratorio', 'Otro']).optional(),
  precioCompra: z.coerce.number().optional(),
  imei: z.string().optional().default(''),
  pin: z.string().optional().default(''),
  correo_asociado: z.string().optional().default(''),
  equipo_asociado: z.string().optional().default(''),
  dominio: z.string().optional().default(''),
  anydesk: z.string().optional().default(''),
  tipo_garantia: z.string().optional().default(''),
  email: z.string().optional().default(''),
  fotoUrl: z.string().url().optional(),
  fechaEvidencia: z.union([z.date(), z.string()]).optional(),
});

export const InventarioEquipoSchema = InventarioEquipoObjectSchema.refine((data) => {
    if ((data.estado === 'ASIGNADO' || data.estado === 'Activo') && !data.usuarioAsignado) {
        return false;
    }
    return true;
}, {
    message: "Si el estado es 'Asignado' o 'Activo', se debe especificar un responsable.",
    path: ["usuarioAsignado"],
});

export const PartialInventarioEquipoSchema = InventarioEquipoObjectSchema.partial();
export type InventarioEquipoData = z.infer<typeof InventarioEquipoSchema>;

export const ComponentesEnum = ["Disco", "Memoria", "Teclado", "Mouse", "Base", "Adaptador", "Otros"] as const;
type ComponenteKey = typeof ComponentesEnum[number];

const ComponentesSchema = z.object(
  Object.fromEntries(
    ComponentesEnum.map(key => [key, z.boolean().optional().default(false)])
  ) as Record<ComponenteKey, z.ZodOptional<z.ZodDefault<z.ZodBoolean>>>
).default(Object.fromEntries(
  ComponentesEnum.map(key => [key, false])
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

export const EquipoItemSchema = z.object({
  tipo: z.string().optional().default(''),
  marca: z.string().optional().default(''),
  modelo: z.string().trim().optional().default(''),
  serial: z.string().trim().optional().default(''),
  placa: z.string().trim().optional().default(''),
});

export const ActaDataSchema = z.object({
  id: z.string().optional().default(''),
  consecutivo: z.string().optional().default(''),
  status: z.enum(['Borrador', 'Finalizado']).optional().default('Borrador'),
  serials: z.array(z.string()).optional(),
  fechaCreacion: z.union([z.date(), z.string()]).optional(),
  fechaMantenimiento: z.union([z.date(), z.string()]).optional().default(() => new Date().toISOString()),
  // New fields for layout homogenization
  noCaso: z.string().optional().default(''),
  nombreEquipo: z.string().optional().default(''),
  responsable: z.string().optional().default(''),
  idUsuarioRed: z.string().optional().default(''),
  area: z.string().optional().default(''),
  puesto: z.string().optional().default(''),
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

export const TipoActaSchema = z.enum(['ENTREGA', 'RETIRO', 'REUBICACION']);
export type TipoActa = z.infer<typeof TipoActaSchema>;

export const UbicacionSchema = z.object({
  regional: z.string().optional(),
  sede: z.string().default(''),
  piso: z.string().optional().default(''),
  puesto: z.string().optional().default(''),
  area: z.string().optional().default(''),
});

export const UsuarioRefSchema = z.object({
  nombre: z.string().default(''),
  cc: z.string().default(''),
  idRed: z.string().optional().default(''),
  telefono: z.string().optional().default(''),
});

export const EquipoPortatilSchema = z.object({
    placa: z.string().optional().default(''),
    marca: z.string().optional().default(''),
    sn: z.string().optional().default(''),
    modelo: z.string().optional().default(''),
    procesador: z.string().optional().default(''),
    ram: z.string().optional().default(''),
    disco: z.string().optional().default(''),
    so: z.string().optional().default(''),
});

export const EquipoPerifericosSchema = z.object({
    asignados: z.array(z.string()).optional(),
    trasladados: z.array(z.string()).optional(),
}).optional();

export const EquipoSchema = z.object({
    nombreEquipo: z.string().optional(),
    responsable: z.string().optional(),
    portatil: EquipoPortatilSchema,
    perifericos: EquipoPerifericosSchema,
});
export type Equipo = z.infer<typeof EquipoSchema>;

export const ReubicacionDataSchema = z.object({
  origen: UbicacionSchema.extend({ responsable: z.string().optional() }),
  destino: UbicacionSchema.extend({ responsable: z.string().optional() }),
  checklist: z.object({
    equipoFuncional: z.boolean().default(false),
    perifericosCompletos: z.boolean().default(false),
    transporteAutorizado: z.boolean().default(false),
  })
});
export type ReubicacionData = z.infer<typeof ReubicacionDataSchema>;

export const RetiroDataSchema = z.object({
  devolucion: z.record(z.boolean()).optional(),
  condicion: z.enum(['Operativo', 'Con fallas', 'Irreparable']).optional(),
  backup: z.boolean().default(false),
  formateoBajoNivel: z.boolean().default(false),
  observacionesTecnico: z.string().optional(),
});
export type RetiroData = z.infer<typeof RetiroDataSchema>;

export const ActaEquipoSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  tipo: TipoActaSchema,
  noCaso: z.string().optional().default(''),
  fecha: z.string().optional(),
  ubicacion: UbicacionSchema.optional(),
  usuario: UsuarioRefSchema.optional(),
  equipo: EquipoSchema.optional(),
  softwareInstalado: z.array(z.string()).optional(),
  observaciones: z.string().optional().default(''),
  valorEquipo: z.coerce.number().optional(),
  depreciacion: z.object({ 
      fechaCompra: z.string().optional(), 
      aniosUso: z.coerce.number().optional() 
  }).optional(),
  reubicacion: ReubicacionDataSchema.optional(),
  retiro: RetiroDataSchema.optional(),
  firmas: z.object({
    soporteOrigenURL: z.string().optional(),
    soporteDestinoURL: z.string().optional(),
    soporteURL: z.string().optional(),
    colaboradorURL: z.string().optional(),
    nuevoResponsableURL: z.string().optional(),
    fechaEntrega: z.union([z.date(), z.string()]).optional(),
    fechaFirma: z.union([z.date(), z.string()]).optional(),
  }).optional(),
  estado: z.enum(['BORRADOR', 'EN_FIRMA', 'FIRMADA', 'CERRADA']).default('BORRADOR'),
  qrHash: z.string().optional(),
  pdfURL: z.string().optional(),
  fechaCreacion: z.union([z.date(), z.string()]).optional(),
});
export type ActaEquipoData = z.infer<typeof ActaEquipoSchema>;

// Alias for backwards compatibility where needed
export const EntregaRetiroActaDataSchema = ActaEquipoSchema;
export type EntregaRetiroActaData = ActaEquipoData;


export const ItemRemisionSchema = z.object({
  inventarioId: z.string(),
  serial: z.string().optional(),
  cantidad: z.coerce.number().min(1).default(1),
  descripcion: z.string().optional(),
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
  elementos: z.array(ItemRemisionSchema).min(1, { message: "Debe haber al menos un elemento en la remisión." }).default([]),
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
  purchasePrice: z.coerce.number().optional(),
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
  mainEquipmentSerial: z.string().optional(),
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
  role: z.array(z.string()).optional(),
  individualPermissions: z.array(z.string()).optional(),
});
export type UserProfileData = z.infer<typeof UserProfileSchema>;

export const ViaticoItemSchema = z.object({
  fechaSalida: z.date({ required_error: "La fecha de salida es requerida." }),
  fechaRetorno: z.date({ required_error: "La fecha de retorno es requerida." }),
  origen: z.string().min(1, 'El origen es requerido.'),
  destino: z.string().min(1, 'El destino es requerido.'),
  transporteIntermunicipal: z.coerce.number().default(0),
  transporteUrbano: z.coerce.number().default(0),
  viaticoPernoctado: z.coerce.number().default(0),
  viaticosSinPernotar: z.coerce.number().default(0),
  alimentacion: z.coerce.number().default(0),
  aplicaHotel: z.boolean().optional().default(false),
  aplicaAlimentacion: z.boolean().optional().default(false),
  aplicaTransporte: z.boolean().optional().default(false),
  aplicaViaticoSinPernotar: z.boolean().optional().default(false),
  aplicaTransporteAereo: z.boolean().optional().default(false),
}).refine(data => {
    if (data.fechaSalida && data.fechaRetorno) {
        return new Date(data.fechaRetorno) >= new Date(data.fechaSalida);
    }
    return true;
}, {
    message: "La fecha de retorno no puede ser anterior a la de salida.",
    path: ["fechaRetorno"],
});
export type ViaticoItem = z.infer<typeof ViaticoItemSchema>;

export const ViaticosDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  fecha: z.union([z.date(), z.string()]),
  fechaCreacion: z.union([z.date(), z.string()]).optional(),
  equipoSerial: z.string().optional(),
  aplicaHotel: z.boolean().optional().default(false),
  aplicaAlimentacion: z.boolean().optional().default(false),
  aplicaTransporte: z.boolean().optional().default(false),
  aplicaViaticoSinPernotar: z.boolean().optional().default(false),
  aplicaTransporteAereo: z.boolean().optional().default(false),
  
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
  status: z.enum(['Pendiente', 'Aprobado por Lider', 'Aprobado por Gerencia', 'Rechazado', 'Pagado', 'Programado', 'Anulado']).default('Pendiente'),
  rejectionReason: z.string().optional(),
  
  // Campos de Trazabilidad
  firmaSolicitanteFirma: z.string().optional(),
  fechaAprobadoLider: z.union([z.date(), z.string()]).optional().nullable(),
  aprobadoPorLiderNombre: z.string().optional(),
  aprobadoPorLiderFirma: z.string().optional(),
  fechaAprobadoGerencia: z.union([z.date(), z.string()]).optional().nullable(),
  aprobadoPorGerenciaNombre: z.string().optional(),
  aprobadoPorGerenciaFirma: z.string().optional(),
  fechaProgramado: z.union([z.date(), z.string()]).optional().nullable(),
  programadoPorNombre: z.string().optional(),
  fechaProgramadaPago: z.union([z.date(), z.string()]).optional().nullable(),
  fechaPagado: z.union([z.date(), z.string()]).optional().nullable(),
  pagadoPorNombre: z.string().optional(),
  fechaAnulado: z.union([z.date(), z.string()]).optional().nullable(),
  anuladoPorNombre: z.string().optional(),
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

export const EquipoPrestamoSolicitadoSchema = z.object({ 
  tipo: z.string(), 
  selected: z.boolean(),
  cantidad: z.coerce.number().min(1).default(1),
  accesorios: z.string().optional().default(''),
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
  equiposEntregados: z.array(EquipoItemSchema).optional(),
  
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
  description: z.string(),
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

export const AnalyzeEquipmentInputSchema = z.object({
    nombre: z.string().optional(),
    serial: z.string().optional(),
    sede: z.string().optional(),
    area: z.string().optional(),
    usuario: z.string().optional(),
});
export type AnalyzeEquipmentInput = z.infer<typeof AnalyzeEquipmentInputSchema>;

export const AnalyzeEquipmentOutputSchema = z.string();
export type AnalyzeEquipmentOutput = z.infer<typeof AnalyzeEquipmentOutputSchema>;

// Knowledge Base AI Flow
export const KnowledgeBaseInputSchema = z.object({
  query: z.string(),
  documentContent: z.string().optional(), // Make document content optional
});
export type KnowledgeBaseInput = z.infer<typeof KnowledgeBaseInputSchema>;
export const KnowledgeBaseOutputSchema = z.string();
export type KnowledgeBaseOutput = z.infer<typeof KnowledgeBaseOutputSchema>;

// Redactar Solicitud Support Flow
export const RedactarSolicitudInputSchema = z.object({
  nombreEquipo: z.string().optional(),
  serial: z.string().optional(),
  usuarioAsignado: z.string().optional(),
  ubicacion: z.string().optional(),
  analisisIA: z.string(),
});
export type RedactarSolicitudInput = z.infer<typeof RedactarSolicitudInputSchema>;

export const RedactarSolicitudOutputSchema = z.object({
  asunto: z.string().describe("El asunto conciso y descriptivo para un correo electrónico de solicitud de soporte."),
  cuerpo: z.string().describe("El cuerpo del correo electrónico, redactado de forma profesional y detallada, solicitando el mantenimiento o revisión del equipo."),
});
export type RedactarSolicitudOutput = z.infer<typeof RedactarSolicitudOutputSchema>;


// Generate Support Response Flow
export const GenerateSupportResponseInputSchema = z.object({
  userName: z.string().min(1, "El nombre del usuario es requerido.").describe("Nombre del usuario final."),
  technicianName: z.string().min(1, "El nombre del técnico es requerido.").describe("Nombre del técnico de soporte."),
  caseNumber: z.string().optional().describe("El número de caso o ticket asociado (Ej: ZT-12345)."),
  interactionType: z.enum([
    'initial_contact', 
    'follow_up_advances',
    'follow_up_paused',
    'follow_up_escalated',
    'follow_up_resolved',
    'email_response'
  ]).describe("El tipo de interacción con el usuario."),
  issueSummary: z.string().min(10, "El resumen debe tener al menos 10 caracteres.").describe("Un breve resumen del problema o solicitud del usuario."),
  screenshotDataUri: z.string().optional().describe("Una captura de pantalla del problema, como un URI de datos. Formato esperado: 'data:<mimetype>;base64,<encoded_data>'."),
});
export type GenerateSupportResponseInput = z.infer<typeof GenerateSupportResponseInputSchema>;

export const GenerateSupportResponseOutputSchema = z.object({
  script: z.string().describe("El guion de comunicación completo y bien redactado que el técnico debe usar."),
  keyPoints: z.array(z.string()).describe("Una lista de 2-3 recordatorios o puntos clave del protocolo que el técnico no debe olvidar durante la interacción."),
});
export type GenerateSupportResponseOutput = z.infer<typeof GenerateSupportResponseOutputSchema>;

export const TaskHistoryEntrySchema = z.object({
  timestamp: z.union([z.date(), z.string()]),
  userId: z.string(),
  userName: z.string(),
  action: z.string(),
  details: z.string().optional(),
});
export type TaskHistoryEntry = z.infer<typeof TaskHistoryEntrySchema>;

export const TaskSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "El título es requerido."),
  description: z.string().optional().default(''),
  resolutionDetails: z.string().optional().default(''),
  regional: z.string().optional(),
  municipio: z.string().optional(),
  history: z.array(TaskHistoryEntrySchema).optional().default([]),
  status: z.enum(["PENDIENTE", "EN CURSO", "EN ESPERA", "COMPLETADO"]).default("PENDIENTE"),
  priority: z.enum(["BAJA", "MEDIA", "ALTA", "URGENTE"]).default("MEDIA"),
  taskType: z.enum(["MANTENIMIENTO", "REVISION", "ACOMPAÑAMIENTO", "OTRO"]).optional().default("OTRO"),
  assigneeId: z.string().optional().nullable(),
  reporterId: z.string().optional().nullable(),
  assetId: z.string().optional().nullable(),
  assetIds: z.array(z.string()).optional(), // For multiple assets
  peripheralSerial: z.string().optional().nullable(),
  startDate: z.union([z.date(), z.string()]).optional().nullable(),
  endDate: z.union([z.date(), z.string()]).optional().nullable(),
  createdAt: z.union([z.date(), z.string()]).optional(),
  updatedAt: z.union([z.date(), z.string()]).optional(),
}).refine(data => {
    if (data.startDate && data.endDate) {
        return new Date(data.endDate) >= new Date(data.startDate);
    }
    return true;
}, {
    message: "La fecha de fin no puede ser anterior a la de inicio.",
    path: ["endDate"],
});
export type TaskData = z.infer<typeof TaskSchema>;

// Maintenance Planner AI Schemas
export const MaintenanceEquipmentItemSchema = z.object({
  id: z.string(),
  nombreEquipo: z.string(),
  usuarioAsignado: z.string(),
  ubicacion: z.string(),
  serial: z.string(),
});

export const MaintenancePlanInputSchema = z.object({
  municipio: z.string(),
  equipment: z.array(MaintenanceEquipmentItemSchema),
});

export const MaintenancePlanSchema = z.object({
  title: z.string().describe("Un título claro para la visita de mantenimiento."),
  summary: z.string().describe("Un resumen conciso del objetivo general de la visita."),
  tasks: z.array(z.string()).describe("Una lista de tareas específicas y accionables para la visita."),
});
export type MaintenancePlan = z.infer<typeof MaintenancePlanSchema>;

export const MantenimientoProgramadoObjectSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "El título es requerido."),
  startDate: z.date({ required_error: "La fecha de inicio es requerida." }),
  endDate: z.date({ required_error: "La fecha de fin es requerida." }),
  municipio: z.string().min(1, "El municipio es requerido."),
  regional: z.string().min(1, "La regional es requerida."),
  assetIds: z.array(z.string()).optional().default([]),
  status: z.enum(["Pendiente", "En Progreso", "Realizado", "Cancelado", "Reprogramado"]).default("Pendiente"),
  observaciones: z.string().optional().default(''),
  reprogramacionObservaciones: z.string().optional().default(''),
  createdAt: z.union([z.date(), z.string()]).optional(),
  viaticoId: z.string().optional(),
  assigneeId: z.string().optional().nullable(),
  priority: z.enum(["BAJA", "MEDIA", "ALTA", "URGENTE"]).optional().default("MEDIA"),
});

export const MantenimientoProgramadoSchema = MantenimientoProgramadoObjectSchema.refine(
  (data) => !data.endDate || !data.startDate || new Date(data.endDate) >= new Date(data.startDate),
  {
    message: "La fecha de fin no puede ser anterior a la de inicio.",
    path: ["endDate"],
  }
).refine((data) => data.status !== 'Reprogramado' || (data.reprogramacionObservaciones && data.reprogramacionObservaciones.trim().length > 0), {
    message: 'Debe especificar el motivo de la reprogramación.',
    path: ['reprogramacionObservaciones'],
});

export type MantenimientoProgramadoData = z.infer<typeof MantenimientoProgramadoSchema>;

export const DocumentoSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "El título es requerido."),
  slug: z.string().min(1, "La URL (slug) es requerida.").regex(/^[a-z0-9-]+$/, "La URL solo puede contener letras minúsculas, números y guiones."),
  description: z.string().min(1, "La descripción es requerida."),
  content: z.string().min(1, "El contenido es requerido."),
  tags: z.array(z.string()).optional().default([]),
  createdAt: z.union([z.date(), z.string()]).optional(),
});
export type DocumentoData = z.infer<typeof DocumentoSchema>;
```
</change>
  <change>
    <file>src/lib/actions/tasks.ts</file>
    <content><![CDATA[
'use server';

import { db } from '@/lib/firebase';
import { collection, getDocs, doc, addDoc, updateDoc, Timestamp, orderBy, query, getDoc, arrayUnion, where, deleteDoc } from 'firebase/firestore';
import type { TaskData } from '@/lib/schema';
import { TaskSchema } from '@/lib/schema';
import { revalidatePath } from 'next/cache';
import { getUserProfile } from './users';

const toISOStringOrNull = (date: any): string | null => {
    if (!date) return null;
    if (date instanceof Timestamp) return date.toDate().toISOString();
    if (date instanceof Date) return date.toISOString();
    if (typeof date === 'string' || typeof date === 'number') {
        const d = new Date(date);
        if (!isNaN(d.getTime())) return d.toISOString();
    }
    return null;
};


export async function getTasks(options?: { userId?: string }): Promise<(TaskData & { id: string })[]> {
    try {
        const tasksCollection = collection(db, 'tasks');
        let q = query(tasksCollection);

        if (options?.userId) {
            q = query(tasksCollection, where('reporterId', '==', options.userId));
        }

        const querySnapshot = await getDocs(q);
        
        let data = querySnapshot.docs.map(doc => {
            const docData = doc.data();
            return {
                id: doc.id,
                ...docData,
                createdAt: toISOStringOrNull(docData.createdAt),
                updatedAt: toISOStringOrNull(docData.updatedAt),
                dueDate: toISOStringOrNull(docData.dueDate),
                startDate: toISOStringOrNull(docData.startDate),
                endDate: toISOStringOrNull(docData.endDate),
                history: (docData.history || []).map((entry: any) => ({
                    ...entry,
                    timestamp: toISOStringOrNull(entry.timestamp)
                }))
            } as unknown as TaskData & { id: string };
        });

        // Sort in code
        data.sort((a, b) => new Date(b.createdAt as string).getTime() - new Date(a.createdAt as string).getTime());
        return data;

    } catch (error) {
        console.error("Error fetching tasks: ", error);
        return [];
    }
}

export async function saveTask(data: TaskData, userId: string): Promise<{ success: boolean; id?: string; error?: string }> {
    const validation = TaskSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: validation.error.message };
    }
    try {
        const userProfile = await getUserProfile(userId);

        const initialHistoryEntry = {
            timestamp: Timestamp.now(),
            userId: userId,
            userName: userProfile?.displayName || 'Sistema',
            action: 'Creación de Tarea',
            details: `Tarea creada con prioridad ${data.priority}.`,
        };

        const docRef = await addDoc(collection(db, 'tasks'), {
            ...validation.data,
            history: [initialHistoryEntry],
            reporterId: userId,
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now(),
            startDate: data.startDate ? Timestamp.fromDate(new Date(data.startDate)) : null,
            endDate: data.endDate ? Timestamp.fromDate(new Date(data.endDate)) : null,
        });
        revalidatePath('/soporte/tareas');
        revalidatePath('/soporte/centro-ayuda');
        revalidatePath('/operaciones/planeador');
        return { success: true, id: docRef.id };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function updateTask(id: string, data: Partial<TaskData>, userId: string, comment?: string): Promise<{ success: boolean; error?: string }> {
    const validation = TaskSchema.partial().safeParse(data);
     if (!validation.success) {
        return { success: false, error: validation.error.message };
    }
    try {
        const docRef = doc(db, 'tasks', id);
        const currentDoc = await getDoc(docRef);
        if (!currentDoc.exists()) {
            return { success: false, error: 'Task not found.' };
        }
        const oldData = currentDoc.data() as TaskData;
        const userProfile = await getUserProfile(userId);
        
        let action = 'Actualización de Tarea';
        let details = comment || 'Tarea actualizada.';

        if (data.status && data.status !== oldData.status) {
            action = 'Cambio de Estado';
            details = `Estado cambiado de ${oldData.status || 'N/A'} a ${data.status}.`;
            if (comment) {
                details += ` Motivo: ${comment}`;
            }
        } else if (comment) {
            action = 'Comentario Agregado';
            details = comment;
        }

        const historyEntry = {
          timestamp: Timestamp.now(),
          userId: userId,
          userName: userProfile?.displayName || 'Sistema',
          action,
          details,
        };
        
        const payload: any = {
            ...validation.data,
            history: arrayUnion(historyEntry),
            updatedAt: Timestamp.now(),
        };
        
        if (data.startDate) payload.startDate = Timestamp.fromDate(new Date(data.startDate as string));
        if (data.endDate) payload.endDate = Timestamp.fromDate(new Date(data.endDate as string));


        // If the new status is 'COMPLETADO', also update the resolutionDetails field for quick access
        if (data.status === 'COMPLETADO' && comment) {
            payload.resolutionDetails = comment;
        }


        await updateDoc(docRef, payload);
        revalidatePath('/soporte/tareas');
        revalidatePath('/operaciones/planeador');
        revalidatePath('/soporte/centro-ayuda');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function deleteTask(id: string): Promise<{ success: boolean; error?: string }> {
    if (!id) return { success: false, error: "Task ID is required." };
    try {
        await deleteDoc(doc(db, "tasks", id));
        revalidatePath('/operaciones/planeador');
        revalidatePath('/soporte/centro-ayuda');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting task:", error);
        return { success: false, error: error.message };
    }
}
