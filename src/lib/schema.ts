
'use server';

import { z } from 'zod';

// --- ENUMS Y CONSTANTES ---

export const equipoTipos = ["LAPTOP", "ESCRITORIO", "TODO EN UNO", "MONITOR", "IMPRESORA", "ESCANER", "TELEFONO IP", "CPU", "SERVIDOR", "OTRO"] as const;
export const equipoMarcas = ["HP", "DELL", "LENOVO", "ASUS", "ACER", "APPLE", "SAMSUNG", "LG", "MICROSOFT", "TOSHIBA", "SONY", "HUAWEI", "XIAOMI", "EPSON", "CANON", "BROTHER", "KYOCERA", "LEXMARK", "OKIDATA", "RICOH", "XEROX", "ZEBRA", "3NSTAR", "POLYCOM", "GRANDSTREAM", "YEALINK", "AVAYA", "CISCO", "OTRA"] as const;
export const equipoEstados = ["ASIGNADO", "EN BODEGA", "EN REPARACIÓN", "DE BAJA", "HURTADO", "EN DIAGNÓSTICO", "EN TRÁNSITO", "ACTIVO", "INACTIVO"] as const;
export const sistemaOperativoOptions = ["Windows 10 Pro", "Windows 11 Pro", "Windows 10 Home", "Windows 11 Home", "Windows Server", "Linux", "macOS", "No Aplica"] as const;
export const processorOptions = ["Intel Core i3", "Intel Core i5", "Intel Core i7", "Intel Core i9", "AMD Ryzen 3", "AMD Ryzen 5", "AMD Ryzen 7", "AMD Ryzen 9", "Intel Celeron", "Intel Pentium", "Otro"] as const;
export const memoryOptions = ["4GB", "8GB", "12GB", "16GB", "24GB", "32GB", "64GB", "128GB"] as const;

export const ComponentesEnum = ["Mouse", "Teclado", "Cargador", "Maletín", "Base", "Guaya", "Candado", "Monitor", "Impresora", "Escaner", "Diadema"];
export const OtrosDispositivosEnum = ["dDuro", "memoria", "ddExt", "memoriaUsb", "maletin", "guaya", "adaptador", "dokinq", "baseDisipadora", "cuales", "serial"];
export const EscenarioPrestamoEnum = ["teletrabajo", "trabajoEnCasa", "trabajoRemoto", "evento", "incapacidad", "reemplazo", "capacitacion", "danoEquipo"];

export const hardwareSoftwareTasksList = [
    "Limpieza de componentes internos de la CPU (Tarjeta madre, memorias, disco duro, etc.)",
    "Limpieza de carcasas, pantalla y periféricos (Teclado, Mouse).",
    "Verificación del estado de los puertos USB, HDMI, etc.",
    "Verificación de cargadores y baterías.",
    "Verificación de unidades de DVD y bandejas.",
    "Actualización del sistema operativo Windows.",
    "Actualizaciones de Antivirus y escaneo general.",
    "Ejecución de un CHECKDISK para verificar estado del disco duro.",
    "Ejecución de un liberador de espacio en disco.",
    "Desfragmentación y optimización de unidades de disco.",
    "Actualización de Software (Office, Navegadores, etc.)."
];
export const conectividadTasksList = [
    "Revisión y configuración de la Red LAN.",
    "Revisión y configuración de la Red WIFI.",
    "Validación de políticas de seguridad.",
    "Validación de ingreso al Dominio.",
    "Validación de ingreso al portal de clientes."
];
export const capacitacionTasksList = [
    "Capacitación de ingreso al Dominio.",
    "Capacitación de cambio de contraseña.",
    "Capacitación de Mesa de ayuda.",
    "Capacitación de política de seguridad.",
    "Capacitación para uso de la VPN.",
    "Capacitación de OneDrive.",
    "Capacitación de Teams.",
    "Capacitación de Correo Electrónico."
];
export const evidenciasTasksList = [
    "Foto del equipo antes del mantenimiento (Parte Frontal).",
    "Foto del equipo antes del mantenimiento (Parte Trasera).",
    "Foto del equipo después del mantenimiento (Parte Frontal).",
    "Foto del equipo después del mantenimiento (Parte Trasera).",
    "Sticker de mantenimiento con fecha y firma.",
    "Sticker con información del equipo y la empresa."
];

export const sanitizeTaskKey = (task: string) => task.replace(/[^a-zA-Z0-9]/g, '_');

const buildTaskSchema = (tasks: string[]) => {
    const shape: Record<string, z.ZodTypeAny> = {};
    tasks.forEach(task => {
        shape[sanitizeTaskKey(task)] = z.object({
            aplica: z.boolean().optional(),
            noAplica: z.boolean().optional(),
        }).optional();
    });
    return z.object(shape);
};


// --- ESQUEMAS PRINCIPALES ---

export const EquipoSchema = z.object({
    tipo: z.string().min(1, "El tipo es requerido."),
    marca: z.string().optional(),
    modelo: z.string().optional(),
    serial: z.string().optional(),
    placa: z.string().optional(),
});
export type EquipoData = z.infer<typeof EquipoSchema>;

export const ActaDataSchema = z.object({
    id: z.string().optional(),
    consecutivo: z.string().optional(),
    status: z.enum(['Borrador', 'Finalizado']).optional(),
    nombreUsuario: z.string().min(1, 'El nombre es requerido'),
    cedula: z.string().optional(),
    cargo: z.string().optional(),
    nivel: z.string().optional(),
    sede: z.string().optional(),
    piso: z.string().optional(),
    tel: z.string().optional(),
    semestre: z.string().optional(),
    equipos: z.array(EquipoSchema).optional(),
    componentes: z.record(z.boolean()).optional(),
    novedadEncontrada: z.string().optional(),
    hardwareSoftwareTasks: buildTaskSchema(hardwareSoftwareTasksList).optional(),
    conectividadTasks: buildTaskSchema(conectividadTasksList).optional(),
    capacitacionTasks: buildTaskSchema(capacitacionTasksList).optional(),
    evidenciasTasks: buildTaskSchema(evidenciasTasksList).optional(),
    observaciones: z.string().optional(),
    firmaRecibiFirma: z.string().optional(),
    firmaRecibiNombre: z.string().optional(),
    firmaEntregaFirma: z.string().optional(),
    firmaEntregaNombre: z.string().optional(),
    fechaCreacion: z.union([z.date(), z.string()]).optional(),
    fechaMantenimiento: z.union([z.date(), z.string()]).optional(),
    encuestaCompletada: z.boolean().optional(),
    serials: z.array(z.string()).optional(),
});
export type ActaData = z.infer<typeof ActaDataSchema>;

export const TipoActaSchema = z.enum(["ENTREGA", "RETIRO", "REUBICACION"]);
export type TipoActa = z.infer<typeof TipoActaSchema>;

export const EntregaRetiroActaDataSchema = z.object({
    id: z.string().optional(),
    consecutivo: z.string().optional(),
    tipo: TipoActaSchema,
    fecha: z.union([z.date(), z.string()]).optional(),
    noCaso: z.string().optional(),
    ubicacion: z.object({
        sede: z.string().optional(),
        piso: z.string().optional(),
        puesto: z.string().optional(),
        area: z.string().optional(),
        regional: z.string().optional(),
    }).optional(),
    usuario: z.object({
        nombre: z.string().optional(),
        cc: z.string().optional(),
        idRed: z.string().optional(),
        telefono: z.string().optional(),
    }).optional(),
    equipo: z.object({
        nombreEquipo: z.string().optional(),
        responsable: z.string().optional(),
        portatil: z.object({
            placa: z.string(),
            marca: z.string(),
            sn: z.string(),
            modelo: z.string(),
            procesador: z.string().optional(),
            ram: z.string().optional(),
            disco: z.string().optional(),
            so: z.string().optional(),
        }),
        perifericos: z.object({
            asignados: z.array(z.string()).optional(),
            trasladados: z.array(z.string()).optional(),
        }).optional(),
    }).optional(),
    retiro: z.object({
        devolucion: z.record(z.boolean()).optional(),
        condicion: z.enum(['Operativo', 'Con fallas', 'Irreparable']).optional(),
        backup: z.boolean().optional(),
        observacionesTecnico: z.string().optional(),
    }).optional(),
    reubicacion: z.object({
        origen: z.object({ regional: z.string(), sede: z.string(), piso: z.string(), puesto: z.string(), responsable: z.string() }).optional(),
        destino: z.object({ regional: z.string(), sede: z.string(), piso: z.string(), puesto: z.string(), responsable: z.string() }).optional(),
        checklist: z.record(z.boolean()).optional(),
    }).optional(),
    observaciones: z.string().optional(),
    softwareInstalado: z.array(z.string()).optional(),
    valorEquipo: z.number().optional(),
    depreciacion: z.object({
        fechaCompra: z.string().optional(),
        aniosUso: z.number().optional(),
    }).optional(),
    firmas: z.object({
        soporteURL: z.string().optional(),
        colaboradorURL: z.string().optional(),
        soporteOrigenURL: z.string().optional(),
        soporteDestinoURL: z.string().optional(),
        nuevoResponsableURL: z.string().optional(),
        fechaEntrega: z.union([z.date(), z.string()]).optional(),
        fechaFirma: z.union([z.date(), z.string()]).optional(),
    }).optional(),
    datosFuncionario: z.object({
        entrega: z.object({ nombre: z.string().optional(), cc: z.string().optional() }),
        recibe: z.object({ nombre: z.string().optional(), cc: z.string().optional() }),
    }).optional(),
    status: z.string().optional(),
    fechaCreacion: z.union([z.date(), z.string()]).optional(),
    noCasoZonatic: z.string().optional(),
    objetivo: z.string().optional(),
    equiposEntregados: z.array(z.object({
        tipo: z.string(),
        marca: z.string(),
        modelo: z.string(),
        serial: z.string(),
        placa: z.string()
    })).optional(),
    accesorios: z.any().optional(),
    entregadoPorNombre: z.string().optional(),
    entregadoPorFirma: z.string().optional(),
    recibidoPorNombre: z.string().optional(),
    recibidoPorFirma: z.string().optional(),
    cedulaUsuario: z.string().optional(),
});
export type EntregaRetiroActaData = z.infer<typeof EntregaRetiroActaDataSchema>;

export const InformeTecnicoDataSchema = z.object({
    consecutivo: z.string().optional(),
    fechaInforme: z.union([z.date(), z.string()]).optional(),
    ciudad: z.string().min(1, 'La ciudad es requerida'),
    documentoIdentidad: z.string().min(1, 'El documento es requerido'),
    nombreTrabajador: z.string().min(1, 'El nombre es requerido'),
    cargoTrabajador: z.string().min(1, 'El cargo es requerido'),
    nombreAuxiliar: z.string().min(1, 'El nombre del auxiliar es requerido'),
    oficinaTrabajo: z.string().min(1, 'La oficina es requerida'),
    fechaEntregaEquipo: z.union([z.date(), z.string()]).optional(),
    tieneActa: z.enum(['si', 'no', 'sin_respuesta']).nullable(),
    fechaHoraEvento: z.union([z.date(), z.string()]).optional(),
    horaEvento: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Formato de hora inválido (HH:MM)').optional(),
    lugarEvento: z.string().optional(),
    eventos: z.record(z.boolean()).optional(),
    otroEvento: z.string().optional(),
    descripcion: z.string().min(10, 'La descripción debe tener al menos 10 caracteres'),
    partesAfectadas: z.record(z.boolean()).optional(),
    otraParteCual: z.string().optional(),
    diagnosticoTecnico: z.string().min(10, 'El diagnóstico debe tener al menos 10 caracteres'),
    accionRecomendada: z.string().min(10, 'La acción recomendada debe tener al menos 10 caracteres'),
    fotos: z.array(z.string()).optional(),
    entregaNombre: z.string().optional(),
    entregaCargo: z.string().optional(),
    entregaFirma: z.string().optional(),
    recibeNombre: z.string().optional(),
    recibeCargo: z.string().optional(),
    recibeFirma: z.string().optional(),
    fechaCreacion: z.union([z.date(), z.string()]).optional(),
});
export type InformeTecnicoData = z.infer<typeof InformeTecnicoDataSchema>;

export const DispositivoAdicionalSchema = z.object({
  tipo: z.string().optional(),
  marca: z.string().optional(),
  modelo: z.string().optional(),
  serial: z.string().optional(),
  placa: z.string().optional(),
});
export type DispositivoAdicionalData = z.infer<typeof DispositivoAdicionalSchema>;

export const InventarioEquipoSchema = z.object({
  id: z.string().optional(),
  nombreEquipo: z.string().optional(),
  nombre: z.string().optional(),
  tipo: z.string().optional(),
  marca: z.string().optional(),
  modelo: z.string().optional(),
  serial: z.string().optional(),
  placa: z.string().optional(),
  activoFijo: z.string().optional(),
  estado: z.string().optional(),
  usuarioAsignado: z.string().optional(),
  cedula: z.string().optional(),
  email: z.string().optional(),
  regional: z.string().optional(),
  ubicacion: z.string().optional(),
  area: z.string().optional(),
  cargo: z.string().optional(),
  ip: z.string().optional(),
  macAddress: z.string().optional(),
  sistemaOperativo: z.string().optional(),
  processorType: z.string().optional(),
  memoria: z.string().optional(),
  discoDuro: z.string().optional(),
  ultimoLogin: z.union([z.date(), z.string()]).optional().nullable(),
  ultimoArranque: z.union([z.date(), z.string()]).optional().nullable(),
  ultimoEscaneo: z.union([z.date(), z.string()]).optional().nullable(),
  fechaInstalacion: z.union([z.date(), z.string()]).optional().nullable(),
  fechaCompra: z.union([z.date(), z.string()]).optional().nullable(),
  fechaGarantia: z.union([z.date(), z.string()]).optional().nullable(),
  observaciones: z.string().optional(),
  fotoUrl: z.string().optional(),
  padreId: z.string().optional().nullable(),
  dispositivosAdicionales: z.array(DispositivoAdicionalSchema).optional(),
  createdAt: z.union([z.date(), z.string()]).optional(),
  updatedAt: z.union([z.date(), z.string()]).optional(),
  category: z.string().optional(),
  imei: z.string().optional(),
  pin: z.string().optional(),
  correo_asociado: z.string().optional(),
  origen: z.string().optional(),
  precioCompra: z.number().optional(),
});
export const PartialInventarioEquipoSchema = InventarioEquipoSchema.partial();
export type InventarioEquipoData = z.infer<typeof InventarioEquipoSchema>;

export const MantenimientoProgramadoObjectSchema = z.object({
  title: z.string(),
  startDate: z.union([z.date(), z.string()]),
  endDate: z.union([z.date(), z.string()]),
  municipio: z.string(),
  regional: z.string().optional(),
  assetIds: z.array(z.string()).optional(),
  status: z.enum(["Pendiente", "En Progreso", "Realizado", "Cancelado", "Reprogramado"]),
  observaciones: z.string().optional(),
  reprogramacionObservaciones: z.string().optional(),
  viaticoId: z.string().optional(),
  assigneeId: z.string().optional(),
  priority: z.enum(["BAJA", "MEDIA", "ALTA", "URGENTE"]).optional(),
  id: z.string().optional(),
  createdAt: z.union([z.date(), z.string()]).optional(),
});
export type MantenimientoProgramadoData = z.infer<typeof MantenimientoProgramadoObjectSchema>;

export const OrderSchema = z.object({
  id: z.string().optional(),
  orderNumber: z.string().optional(),
  userId: z.string().optional(),
  userEmail: z.string().email(),
  shippingAddress: z.object({
    fullName: z.string().min(1, 'El nombre es requerido'),
    cedula: z.string().optional(),
    address: z.string().min(1, 'La dirección es requerida'),
    city: z.string().min(1, 'La ciudad es requerida'),
    department: z.string().min(1, 'El departamento es requerido'),
    zipCode: z.string().optional(),
    phone: z.string().min(1, 'El teléfono es requerido'),
    mainEquipmentSerial: z.string().optional(),
  }),
  items: z.array(z.object({
    id: z.string(),
    name: z.string(),
    price: z.number(),
    quantity: z.number(),
    imageUrl: z.string().optional(),
  })),
  totalPrice: z.number(),
  status: z.enum(['pending', 'processing', 'shipped', 'delivered', 'cancelled']).default('pending'),
  zonaticCaseNumber: z.string().min(1, 'El número de caso de Zonatic es requerido.'),
  createdAt: z.union([z.date(), z.string()]).optional(),
  cancellationReason: z.string().optional(),
});
export type OrderData = z.infer<typeof OrderSchema>;

export const PrestamoEquipoDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  fechaSolicitud: z.union([z.date(), z.string()]).optional(),
  fechaPrestamo: z.union([z.date(), z.string()]).optional(),
  fechaDevolucion: z.union([z.date(), z.string()]).optional().nullable(),
  usuarioSolicitante: z.string().min(1, 'El nombre del solicitante es requerido.'),
  cargo: z.string().optional(),
  usuarioResponsable: z.string().min(1, 'El nombre del responsable es requerido.'),
  area: z.string().optional(),
  sede: z.string().optional(),
  regional: z.string().optional(),
  puesto: z.string().optional(),
  piso: z.string().optional(),
  tel: z.string().optional(),
  casoZonaTic: z.string().optional(),
  observacionesPrestamo: z.string().optional(),
  observacionesDevolucion: z.string().optional(),
  equipos: z.array(z.object({
    tipo: z.string(),
    selected: z.boolean(),
    cantidad: z.number().optional(),
    accesorios: z.string().optional(),
  })),
  otrosDispositivos: z.record(z.boolean().or(z.string())).optional(),
  escenarioPrestamo: z.record(z.boolean()).optional(),
  datosFuncionario: z.object({
    entrega: z.object({ nombre: z.string().optional(), cc: z.string().optional() }),
    recibe: z.object({ nombre: z.string().optional(), cc: z.string().optional() }),
  }).optional(),
  status: z.enum(['Pendiente', 'Aprobado', 'Rechazado', 'Entregado', 'Devuelto']).default('Pendiente'),
  motivoRechazo: z.string().optional(),
  equipoEntregadoSerial: z.string().optional(),
  fechaInicio: z.union([z.date(), z.string()]).optional(),
  fechaFin: z.union([z.date(), z.string()]).optional(),
  equiposEntregados: z.array(z.object({
    tipo: z.string(),
    marca: z.string(),
    modelo: z.string(),
    serial: z.string(),
    placa: z.string()
  })).optional(),
  entregaFirma: z.string().optional(),
  devolucionFirma: z.string().optional(),
  devueltoPorNombre: z.string().optional(),
  devueltoPorCedula: z.string().optional(),
  aprobadoPorNombre: z.string().optional(),
  aprobadoPorFirma: z.string().optional(),
  fechaAprobacion: z.union([z.date(), z.string()]).optional(),
  recibidoPorNombre: z.string().optional(),
  recibidoPorFirma: z.string().optional(),
  solicitanteCedula: z.string().optional(),
  solicitanteCargo: z.string().optional(),
  nombreSuperior: z.string().optional(),
  cargoSuperior: z.string().optional(),
});
export type PrestamoEquipoData = z.infer<typeof PrestamoEquipoDataSchema>;

export const ProductSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(3, "El nombre debe tener al menos 3 caracteres."),
  description: z.string().optional(),
  price: z.coerce.number().min(0, "El precio no puede ser negativo."),
  stock: z.coerce.number().int().min(0, "El stock no puede ser negativo."),
  category: z.string().optional(),
  imageUrls: z.array(z.string().url("Debe ser una URL válida.").or(z.literal(''))).optional(),
  createdAt: z.union([z.date(), z.string()]).optional(),
  condition: z.enum(['Nuevo', 'Reacondicionado', 'Usado']),
  codigo: z.string().optional(),
  purchasePrice: z.number().optional(),
  origen: z.string().optional(),
});
export type ProductData = z.infer<typeof ProductSchema>;

export const RemisionDataSchema = z.object({
    id: z.string().optional(),
    consecutivo: z.string().optional(),
    fechaSolicitud: z.union([z.date(), z.string()]).optional(),
    origen: z.string().min(1, 'El origen es requerido.'),
    destino: z.string().min(1, 'El destino es requerido.'),
    tiposItems: z.object({
      equipos: z.boolean().optional(),
      facturas: z.boolean().optional(),
      otros: z.boolean().optional(),
    }),
    elementos: z.array(
      z.object({
        inventarioId: z.string().optional(),
        serial: z.string().min(1, 'El serial es requerido.'),
        descripcion: z.string().min(1, 'La descripción es requerida.'),
        cantidad: z.coerce.number().min(1, 'La cantidad debe ser mayor a 0.')
      })
    ).min(1, 'Debe agregar al menos un elemento.'),
    observaciones: z.string().optional(),
    estado: z.enum(['Pendiente', 'Recibido']),
    entregaNombre: z.string().min(1, "El nombre de quien entrega es requerido."),
    entregaCC: z.string().optional(),
    entregaFirma: z.string().min(1, "La firma de quien entrega es requerida."),
    recibeNombre: z.string().optional(),
    recibeCC: z.string().optional(),
    recibeFirma: z.string().optional(),
    fechaCreacion: z.union([z.date(), z.string()]).optional(),
    fechaRecepcion: z.union([z.date(), z.string()]).optional(),
});
export type RemisionData = z.infer<typeof RemisionDataSchema>;

export const SatisfaccionMantenimientoSchema = z.object({
    actaId: z.string(),
    actaConsecutivo: z.string(),
    resuelto: z.enum(['si', 'no', 'sin_respuesta']),
    tiempoRespuesta: z.enum(['si', 'no', 'sin_respuesta']),
    calidad: z.number().min(1, 'La calificación es requerida').max(5),
    comentarios: z.string().optional(),
    fechaCreacion: z.union([z.date(), z.string()]).optional(),
});
export type SatisfaccionMantenimientoData = z.infer<typeof SatisfaccionMantenimientoSchema>;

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

export const SupplierSchema = z.object({
  id: z.string().optional(),
  nombre: z.string().min(3, "El nombre es requerido."),
  nit: z.string().optional(),
  direccion: z.string().optional(),
  ciudad: z.string().optional(),
  telefono: z.string().optional(),
  email: z.string().email("Correo inválido").optional().or(z.literal('')),
  contacto: z.string().optional(),
});
export type SupplierData = z.infer<typeof SupplierSchema>;

export const TaskSchema = z.object({
  title: z.string().min(3, "El título es requerido."),
  description: z.string().optional(),
  status: z.enum(["PENDIENTE", "EN CURSO", "EN ESPERA", "COMPLETADO"]),
  priority: z.enum(["BAJA", "MEDIA", "ALTA", "URGENTE"]),
  assigneeId: z.string().nullable().optional(),
  reporterId: z.string().optional(),
  assetId: z.string().nullable().optional(),
  dueDate: z.union([z.date(), z.string()]).nullable().optional(),
  createdAt: z.union([z.date(), z.string()]).optional(),
  updatedAt: z.union([z.date(), z.string()]).optional(),
  resolutionDetails: z.string().optional(),
  taskType: z.string().optional(),
  regional: z.string().optional(),
  municipio: z.string().optional(),
  peripheralSerial: z.string().nullable().optional(),
  startDate: z.union([z.date(), z.string()]).nullable().optional(),
  endDate: z.union([z.date(), z.string()]).nullable().optional(),
  history: z.array(z.any()).optional(),
  maintenanceVisitId: z.string().optional(),
});
export type TaskData = z.infer<typeof TaskSchema>;

export const TelepresenciaRoomEnum = ["SALA_TI", "SALA_GERENCIA", "SALA_MAGANGUE", "SALA_EL_CARMEN", "SALA_RONDA_REAL", "SALA_CONCEPCION", "SALA_BARRANQUILLA", "SALA_SANTA_MARTA", "SALA_SINCELEJO", "SALA_MONTERIA", "OTRA", "TODAS"] as const;

export const TelepresenciaEventSchema = z.object({
    title: z.string().min(3, "El título es requerido."),
    observation: z.string().optional(),
    start: z.union([z.date(), z.string()]),
    end: z.union([z.date(), z.string()]),
    rooms: z.array(z.enum(TelepresenciaRoomEnum)).min(1, "Debe seleccionar al menos una sala."),
    user: z.string(),
}).refine(data => new Date(data.end) > new Date(data.start), {
    message: "La fecha de finalización debe ser posterior a la fecha de inicio.",
    path: ["end"],
});
export type TelepresenciaEventData = z.infer<typeof TelepresenciaEventSchema>;

export const TutorialSchema = z.object({
    title: z.string().min(1, "El título es requerido."),
    slug: z.string().regex(/^[a-z0-9-]+$/, "La URL solo puede contener letras minúsculas, números y guiones."),
    description: z.string().min(1, "La descripción es requerida."),
    steps: z.array(z.object({
        title: z.string().min(1, "El título del paso es requerido."),
        content: z.string().min(1, "El contenido del paso es requerido."),
        imageSrc: z.string().url("Debe ser una URL válida.").or(z.literal('')).optional(),
    })).min(1, "Debe haber al menos un paso."),
    notes: z.string().optional(),
    createdAt: z.union([z.date(), z.string()]).optional(),
});
export type TutorialData = z.infer<typeof TutorialSchema>;

export const DocumentoSchema = z.object({
  title: z.string().min(1, "El título es requerido."),
  slug: z.string().min(1, "La URL (slug) es requerida.").regex(/^[a-z0-9-]+$/, "La URL solo puede contener letras minúsculas, números y guiones."),
  description: z.string().min(1, "La descripción es requerida."),
  content: z.string().min(1, "El contenido no puede estar vacío."),
  tags: z.array(z.string()).optional(),
  createdAt: z.union([z.date(), z.string()]).optional(),
});
export type DocumentoData = z.infer<typeof DocumentoSchema>;


// --- ESQUEMAS DE USUARIO Y PERMISOS ---

export const UserProfileSchema = z.object({
  id: z.string().optional(),
  email: z.string().email(),
  displayName: z.string().optional().nullable(),
  photoURL: z.string().url().optional().nullable(),
  createdAt: z.union([z.date(), z.string()]).optional(),
  firstName: z.string().optional().nullable(),
  lastName: z.string().optional().nullable(),
  cargo: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  phoneNumber: z.string().optional().nullable(),
  documentoIdentidad: z.string().optional().nullable(),
  dependencia: z.string().optional().nullable(),
  nombreSuperior: z.string().optional().nullable(),
  cargoSuperior: z.string().optional().nullable(),
  role: z.array(z.string()).optional().nullable(),
  regional: z.string().optional().nullable(),
  individualPermissions: z.array(z.string()).optional(),
});
export type UserProfileData = z.infer<typeof UserProfileSchema>;

export const RoleSchema = z.object({
  id: z.string(),
  name: z.string(),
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


// --- ESQUEMAS DE IA ---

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

export const GenerateSupportResponseInputSchema = z.object({
  technicianName: z.string(),
  userName: z.string(),
  caseNumber: z.string().optional(),
  interactionType: z.enum(['initial_contact', 'follow_up_advances', 'follow_up_paused', 'follow_up_escalated', 'follow_up_resolved', 'email_response']),
  issueSummary: z.string(),
  screenshotDataUri: z.string().optional(),
});
export type GenerateSupportResponseInput = z.infer<typeof GenerateSupportResponseInputSchema>;

export const GenerateSupportResponseOutputSchema = z.object({
  script: z.string().describe('El guion de conversación detallado que el técnico debe seguir.'),
  keyPoints: z.array(z.string()).describe('Una lista de 2-3 puntos clave o recordatorios del protocolo.'),
});
export type GenerateSupportResponseOutput = z.infer<typeof GenerateSupportResponseOutputSchema>;

export const KnowledgeBaseInputSchema = z.object({
  query: z.string(),
  documentContent: z.string().optional(),
});
export type KnowledgeBaseInput = z.infer<typeof KnowledgeBaseInputSchema>;
export const KnowledgeBaseOutputSchema = z.string();
export type KnowledgeBaseOutput = z.infer<typeof KnowledgeBaseOutputSchema>;

export const RedactarSolicitudInputSchema = z.object({
  nombreEquipo: z.string().optional(),
  serial: z.string().optional(),
  usuarioAsignado: z.string().optional(),
  ubicacion: z.string().optional(),
  analisisIA: z.string(),
});
export type RedactarSolicitudInput = z.infer<typeof RedactarSolicitudInputSchema>;

export const RedactarSolicitudOutputSchema = z.object({
  asunto: z.string(),
  cuerpo: z.string(),
});
export type RedactarSolicitudOutput = z.infer<typeof RedactarSolicitudOutputSchema>;

export const MaintenancePlanInputSchema = z.object({
  municipio: z.string(),
  equipment: z.array(z.object({
    id: z.string(),
    nombreEquipo: z.string(),
    usuarioAsignado: z.string().optional(),
    ubicacion: z.string().optional(),
    serial: z.string().optional(),
  })),
});

export const MaintenancePlanSchema = z.object({
  title: z.string().describe("Título del plan de mantenimiento, ej: 'Plan de Mantenimiento Preventivo - Cartagena'"),
  summary: z.string().describe("Resumen conciso del objetivo de la visita."),
  tasks: z.array(z.string()).describe("Lista detallada de tareas a realizar, una por equipo."),
});
export type MaintenancePlan = z.infer<typeof MaintenancePlanSchema>;

export const EncuestaPreguntaSchema = z.object({
    texto: z.string().min(10, 'La pregunta debe tener al menos 10 caracteres.'),
    aplicativo: z.string().optional(),
    categoria: z.enum(['Servicio', 'Aplicativo', 'Infraestructura']),
    semestre: z.string().regex(/^\d{4}-\d$/, 'El formato debe ser AAAA-S, ej: 2024-1'),
    activa: z.boolean().default(true),
});
export type EncuestaPreguntaData = z.infer<typeof EncuestaPreguntaSchema>;

export const StockMovementSchema = z.object({
  id: z.string().optional(),
  productId: z.string(),
  type: z.enum(['in', 'out']),
  quantity: z.number().min(1),
  date: z.string(),
  supplier: z.string().optional(),
  numeroFactura: z.string().optional(),
  destination: z.string().optional(),
  area: z.string().optional(),
  observaciones: z.string().optional(),
  responsable: z.string().optional(),
  bodega: z.string().optional(),
  precioCompra: z.number().optional(),
});
export type StockMovementData = z.infer<typeof StockMovementSchema>;

export const InventarioProductoFormSchema = z.object({
    nombre: z.string().min(3, "El nombre debe tener al menos 3 caracteres."),
    description: z.string().optional(),
    categoria: z.string().min(3, "La categoría es requerida."),
    codigo: z.string().optional(),
    stock: z.coerce.number().int().min(0, "El stock no puede ser negativo."),
    servitag: z.string().optional(),
    numeroActivo: z.string().optional(),
    condition: z.enum(['Nuevo', 'Reacondicionado']),
    imageUrls: z.array(z.string().url().or(z.literal(''))).optional(),
});

export type InventarioProductoFormValues = z.infer<typeof InventarioProductoFormSchema>;

    