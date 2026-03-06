
"use client";

import { z } from 'zod';

// --- Enums and Constants ---

export const equipoTipos = ["LAPTOP", "ESCRITORIO", "TODO EN UNO", "MONITOR", "IMPRESORA", "ESCANER", "CPU", "SERVIDOR", "TELECOMUNICACIONES", "OTRO"] as const;
export const equipoMarcas = ["HP", "DELL", "LENOVO", "ASUS", "ACER", "APPLE", "MSI", "SAMSUNG", "LG", "EPSON", "CANON", "BROTHER", "OTRA"] as const;
export const equipoEstados = ["ASIGNADO", "EN BODEGA", "EN REPARACIÓN", "DE BAJA", "HURTADO", "ACTIVO"] as const;
export const sistemaOperativoOptions = ["Windows 10 Pro", "Windows 11 Pro", "Windows Server", "Linux", "macOS", "Otro"] as const;
export const processorOptions = ["Intel Core i3", "Intel Core i5", "Intel Core i7", "Intel Core i9", "AMD Ryzen 3", "AMD Ryzen 5", "AMD Ryzen 7", "AMD Ryzen 9", "Intel Xeon", "Otro"] as const;
export const memoryOptions = ["4GB", "8GB", "12GB", "16GB", "24GB", "32GB", "64GB", "128GB", "Otro"] as const;
export const ComponentesEnum = ["Mouse", "Teclado", "Cargador", "Maletin", "Base", "Guaya", "Candado"] as const;

export const hardwareSoftwareTasksList = [
    'Revisión y actualización del sistema operativo y software de base.',
    'Limpieza de archivos temporales y optimización del rendimiento.',
    'Escaneo y eliminación de malware y virus.',
    'Verificación del estado del disco duro y memoria RAM.',
    'Limpieza física interna y externa del equipo.',
    'Verificación de conexiones y periféricos.',
    'Actualización de controladores (drivers).',
];

export const conectividadTasksList = [
    'Verificación de la conexión de red (cableada/inalámbrica).',
    'Revisión de la configuración de red (IP, DNS, etc.).',
    'Pruebas de conectividad a servicios internos y externos.',
    'Validación de acceso a Datacenter y recursos compartidos.',
];

export const capacitacionTasksList = [
    'Orientación sobre políticas de seguridad de la información.',
    'Capacitación en el uso de herramientas corporativas (Jira, Office 365, etc.).',
    'Recordatorio sobre el buen uso de los equipos tecnológicos.',
];

export const evidenciasTasksList = [
    'Fotografía del estado general del equipo.',
    'Captura de pantalla de la configuración del sistema.',
    'Registro de seriales de componentes internos.',
];

export const sanitizeTaskKey = (task: string): string => {
  return task.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();
};

const dateOrString = z.union([z.date(), z.string(), z.any()]).optional().nullable();


// --- Schemas ---

// USER & PERMISSIONS
export const UserProfileSchema = z.object({
  id: z.string().optional(),
  email: z.string().email(),
  displayName: z.string().optional().nullable(),
  photoURL: z.string().url().optional().nullable(),
  firstName: z.string().optional().nullable(),
  lastName: z.string().optional().nullable(),
  role: z.array(z.string()).optional(),
  individualPermissions: z.array(z.string()).optional(),
  cargo: z.string().optional().nullable(),
  regional: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  dependencia: z.string().optional().nullable(),
  nombreSuperior: z.string().optional().nullable(),
  cargoSuperior: z.string().optional().nullable(),
  documentoIdentidad: z.string().optional().nullable(),
  phoneNumber: z.string().optional().nullable(),
  createdAt: dateOrString,
});
export type UserProfileData = z.infer<typeof UserProfileSchema>;

export const PermissionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
});
export type Permission = z.infer<typeof PermissionSchema>;

export const RoleSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  permissions: z.array(z.string()),
});
export type RoleData = z.infer<typeof RoleSchema>;

// INVENTORY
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
    nombre: z.string().optional(), // Legacy
    nombreEquipo: z.string().min(1, "El nombre del equipo es requerido."),
    serial: z.string().optional().nullable(),
    placa: z.string().optional().nullable(),
    tipo: z.string().optional().nullable(),
    marca: z.string().optional().nullable(),
    modelo: z.string().optional().nullable(),
    estado: z.string().optional().nullable(),
    usuarioAsignado: z.string().optional().nullable(),
    cedula: z.string().optional().nullable(),
    ubicacion: z.string().optional().nullable(),
    regional: z.string().optional().nullable(),
    area: z.string().optional().nullable(),
    padreId: z.string().optional().nullable(),
    createdAt: dateOrString,
    ultimoLogin: dateOrString,
    ultimoArranque: dateOrString,
    ultimoEscaneo: dateOrString,
    fechaInstalacion: dateOrString,
    dispositivosAdicionales: z.array(DispositivoAdicionalSchema).optional(),
    ip: z.string().optional().nullable(),
    macAddress: z.string().optional().nullable(),
    email: z.string().optional().nullable(),
    sistemaOperativo: z.string().optional().nullable(),
    processorType: z.string().optional().nullable(),
    memoria: z.string().optional().nullable(),
    discoDuro: z.string().optional().nullable(),
    fotoUrl: z.string().optional().nullable(),
    observaciones: z.string().optional().nullable(),
    fechaCompra: dateOrString,
    fechaGarantia: dateOrString,
    activoFijo: z.string().optional().nullable(),
    fechaEvidencia: z.string().optional().nullable(),
    category: z.string().optional().nullable(),
    imei: z.string().optional().nullable(),
    pin: z.string().optional().nullable(),
    correo_asociado: z.string().optional().nullable(),
    origen: z.string().optional().nullable(),
    precioCompra: z.number().optional().nullable(),
    stock: z.number().optional().nullable(),
});
export type InventarioEquipoData = z.infer<typeof InventarioEquipoSchema>;
export const PartialInventarioEquipoSchema = InventarioEquipoSchema.partial();

export const InventarioProductoSchema = z.object({
    nombre: z.string().min(1, 'El nombre es requerido.'),
    description: z.string().optional(),
    stock: z.number().min(0, 'El stock no puede ser negativo.'),
    codigo: z.string().optional(),
    categoria: z.string().min(1, 'La categoría es requerida.'),
    condition: z.enum(['Nuevo', 'Reacondicionado']).optional(),
    servitag: z.string().optional(),
    numeroActivo: z.string().optional(),
    imageUrls: z.array(z.string()).optional(),
    origen: z.string().optional(),
});
export type InventarioProductoFormValues = z.infer<typeof InventarioProductoSchema>;

// E-LAB (PRODUCTS & ORDERS)
export const ProductSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "El nombre es requerido."),
  description: z.string().optional(),
  price: z.coerce.number().min(0, "El precio debe ser positivo."),
  purchasePrice: z.coerce.number().optional(),
  stock: z.coerce.number().min(0, "El stock no puede ser negativo."),
  category: z.string().min(1, "La categoría es requerida."),
  condition: z.enum(['Nuevo', 'Reacondicionado']),
  imageUrls: z.array(z.string().url("Debe ser una URL válida")).optional(),
  origen: z.string().optional(),
  codigo: z.string().optional(),
  createdAt: dateOrString,
});
export type ProductData = z.infer<typeof ProductSchema>;

export const OrderSchema = z.object({
    id: z.string().optional(),
    userId: z.string(),
    userEmail: z.string().email(),
    orderNumber: z.string().optional(),
    items: z.array(z.object({
        id: z.string(),
        name: z.string(),
        price: z.number(),
        quantity: z.number(),
        imageUrl: z.string().optional(),
    })),
    totalPrice: z.number(),
    shippingAddress: z.object({
        fullName: z.string().min(1, "El nombre es requerido."),
        cedula: z.string().min(1, "La cédula es requerida."),
        address: z.string().min(1, "La dirección es requerida."),
        city: z.string().min(1, "La ciudad es requerida."),
        department: z.string().min(1, "El departamento es requerido."),
        zipCode: z.string().optional(),
        phone: z.string().min(1, "El teléfono es requerido."),
        mainEquipmentSerial: z.string().optional(),
    }),
    status: z.enum(['pending', 'processing', 'shipped', 'delivered', 'cancelled']).default('pending'),
    createdAt: dateOrString,
    cancellationReason: z.string().optional(),
    zonaticCaseNumber: z.string().min(1, "El número de caso de Zonatic es requerido."),
    sourceTaskId: z.string().optional().nullable(),
    sourceAssetId: z.string().optional().nullable(),
});
export type OrderData = z.infer<typeof OrderSchema>;


// ACTAS
const TaskChecklistSchema = z.record(z.string(), z.object({
  aplica: z.boolean().optional(),
  noAplica: z.boolean().optional(),
}));

export const ActaDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  nombreUsuario: z.string().optional().nullable(),
  cedula: z.string().optional().nullable(),
  semestre: z.string().optional().nullable(),
  cargo: z.string().optional().nullable(),
  nivel: z.string().optional().nullable(),
  sede: z.string().optional().nullable(),
  piso: z.string().optional().nullable(),
  tel: z.string().optional().nullable(),
  equipos: z.array(DispositivoAdicionalSchema).optional(),
  componentes: z.record(z.enum(ComponentesEnum), z.boolean().optional()).optional(),
  novedadEncontrada: z.string().optional().nullable(),
  hardwareSoftwareTasks: TaskChecklistSchema.optional(),
  conectividadTasks: TaskChecklistSchema.optional(),
  capacitacionTasks: TaskChecklistSchema.optional(),
  evidenciasTasks: TaskChecklistSchema.optional(),
  observaciones: z.string().optional().nullable(),
  firmaRecibiFirma: z.string().optional().nullable(),
  firmaRecibiNombre: z.string().optional().nullable(),
  firmaEntregaFirma: z.string().optional().nullable(),
  firmaEntregaNombre: z.string().optional().nullable(),
  status: z.enum(['Borrador', 'Finalizado']).optional(),
  fechaCreacion: dateOrString,
  fechaMantenimiento: dateOrString,
  encuestaCompletada: z.boolean().optional(),
  serials: z.array(z.string()).optional(),
});
export type ActaData = z.infer<typeof ActaDataSchema>;

// ACTAS ENTREGA/RETIRO
export const TipoActaSchema = z.enum(['ENTREGA', 'RETIRO', 'REUBICACION']);
export type TipoActa = z.infer<typeof TipoActaSchema>;

export const EntregaRetiroActaDataSchema = z.object({
    id: z.string().optional(),
    consecutivo: z.string().optional(),
    tipo: TipoActaSchema.optional(),
    noCaso: z.string().optional(),
    fecha: z.string().optional(),
    ubicacion: z.object({
        regional: z.string().optional(),
        sede: z.string().optional(),
        piso: z.string().optional(),
        puesto: z.string().optional(),
        area: z.string().optional(),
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
            placa: z.string().optional(),
            marca: z.string().optional(),
            sn: z.string().optional(),
            modelo: z.string().optional(),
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
    observaciones: z.string().optional(),
    softwareInstalado: z.array(z.string()).optional(),
    retiro: z.object({
        devolucion: z.record(z.string(), z.boolean()).optional(),
        condicion: z.enum(['Operativo', 'Con fallas', 'Irreparable']).optional(),
        backup: z.boolean().optional(),
        observacionesTecnico: z.string().optional(),
    }).optional(),
    reubicacion: z.object({
        origen: z.object({
            regional: z.string().optional(),
            sede: z.string().optional(),
            piso: z.string().optional(),
            puesto: z.string().optional(),
            responsable: z.string().optional(),
        }).optional(),
        destino: z.object({
            regional: z.string().optional(),
            sede: z.string().optional(),
            piso: z.string().optional(),
            puesto: z.string().optional(),
            responsable: z.string().optional(),
        }).optional(),
        checklist: z.record(z.string(), z.boolean()).optional(),
    }).optional(),
    firmas: z.object({
        soporteURL: z.string().optional(),
        colaboradorURL: z.string().optional(),
        soporteOrigenURL: z.string().optional(),
        soporteDestinoURL: z.string().optional(),
        nuevoResponsableURL: z.string().optional(),
        fechaEntrega: dateOrString,
        fechaFirma: dateOrString,
    }).optional(),
    objetivo: z.string().optional(),
    noCasoZonatic: z.string().optional(),
    cedulaUsuario: z.string().optional(),
    nombreTrabajador: z.string().optional(),
    documentoIdentidad: z.string().optional(),
    cargoTrabajador: z.string().optional(),
    entregadoPorNombre: z.string().optional(),
    entregadoPorFirma: z.string().optional(),
    recibidoPorNombre: z.string().optional(),
    recibidoPorFirma: z.string().optional(),
    equiposEntregados: z.array(z.object({
        tipo: z.string(),
        marca: z.string(),
        modelo: z.string(),
        serial: z.string(),
        placa: z.string(),
    })).optional(),
    accesorios: z.record(z.string(), z.boolean()).optional(),
    observacionesActa: z.string().optional(),
    valorEquipo: z.number().optional(),
    depreciacion: z.object({
        fechaCompra: z.string().optional(),
        aniosUso: z.number().optional(),
    }).optional(),
    tipoActa: z.enum(['ENTREGA', 'RETIRO']).optional(),
    fechaCreacion: dateOrString,
});
export type EntregaRetiroActaData = z.infer<typeof EntregaRetiroActaDataSchema>;

// REEMBOLSO
export const GastoItemSchema = z.object({
  beneficiario: z.string().min(1, "Requerido"),
  nit: z.string().optional(),
  concepto: z.string().min(1, "Requerido"),
  valor: z.number().min(1, "Debe ser mayor a 0"),
});
export type GastoItem = z.infer<typeof GastoItemSchema>;

export const ReembolsoGastoSchema = z.object({
    id: z.string().optional(),
    consecutivo: z.string().optional(),
    fecha: dateOrString.refine(val => val !== null && val !== undefined, { message: "La fecha es requerida." }),
    ciudad: z.string().min(1, "Requerido"),
    responsable: z.string().min(1, "Requerido"),
    doc: z.string().min(1, "Requerido"),
    items: z.array(GastoItemSchema).min(1, "Debe haber al menos un gasto."),
    gastosBancarios: z.number().min(0).optional(),
    valorTotal: z.number(),
    valorEnLetras: z.string().min(1, "Requerido"),
    aprobadoPor: z.string().min(1, "Requerido"),
    estado: z.enum(['Pendiente', 'Aprobado', 'Pagado', 'Rechazado']).default('Pendiente'),
    createdAt: dateOrString,
});
export type ReembolsoGastoData = z.infer<typeof ReembolsoGastoSchema>;

// INFORME TECNICO
export const InformeTecnicoDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  ciudad: z.string().min(1, 'La ciudad es requerida.'),
  fechaInforme: dateOrString,
  fechaEntregaEquipo: dateOrString,
  fechaHoraEvento: dateOrString,
  horaEvento: z.string().optional(),
  documentoIdentidad: z.string().min(1, 'El documento es requerido.'),
  nombreTrabajador: z.string().min(1, 'El nombre es requerido.'),
  cargoTrabajador: z.string().min(1, 'El cargo es requerido.'),
  nombreAuxiliar: z.string().min(1, 'El nombre del auxiliar es requerido.'),
  oficinaTrabajo: z.string().min(1, 'La oficina es requerida.'),
  tieneActa: z.enum(['si', 'no']).nullable(),
  lugarEvento: z.string().min(1, 'El lugar es requerido.'),
  eventos: z.record(z.string(), z.boolean().optional()).refine(val => Object.values(val).some(v => v), { message: "Debe seleccionar al menos una forma de evento." }),
  otroEvento: z.string().optional(),
  descripcion: z.string().min(10, 'La descripción debe ser más detallada.'),
  partesAfectadas: z.record(z.string(), z.boolean().optional()).refine(val => Object.values(val).some(v => v), { message: "Debe seleccionar al menos una parte afectada." }),
  otraParteCual: z.string().optional(),
  diagnosticoTecnico: z.string().min(10, 'El diagnóstico debe ser más detallado.'),
  accionRecomendada: z.string().min(10, 'La acción debe ser más detallada.'),
  fotos: z.array(z.string()).optional(),
  entregaNombre: z.string().optional(),
  entregaCargo: z.string().optional(),
  entregaFirma: z.string().optional(),
  recibeNombre: z.string().optional(),
  recibeCargo: z.string().optional(),
  recibeFirma: z.string().optional(),
  fechaCreacion: dateOrString,
});
export type InformeTecnicoData = z.infer<typeof InformeTecnicoDataSchema>;


export const RemisionItemSchema = z.object({
  serial: z.string(),
  cantidad: z.number().min(1),
  descripcion: z.string().min(1, "La descripción es requerida."),
  inventarioId: z.string().optional(), // Link to inventory item
});

export const RemisionDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  fechaSolicitud: dateOrString,
  fechaCreacion: dateOrString,
  origen: z.string().min(1, "El origen es requerido."),
  destino: z.string().min(1, "El destino es requerido."),
  tiposItems: z.object({
    equipos: z.boolean().optional(),
    facturas: z.boolean().optional(),
    otros: z.boolean().optional(),
  }),
  elementos: z.array(RemisionItemSchema).min(1, "Debe agregar al menos un elemento."),
  observaciones: z.string().optional(),
  estado: z.enum(['Pendiente', 'Recibido']).default('Pendiente'),
  entregaNombre: z.string().min(1, "El nombre de quien entrega es requerido."),
  entregaCC: z.string().optional(),
  entregaFirma: z.string().min(1, "La firma de quien entrega es requerida."),
  recibeNombre: z.string().optional(),
  recibeCC: z.string().optional(),
  recibeFirma: z.string().optional(),
});
export type RemisionData = z.infer<typeof RemisionDataSchema>;

export const TaskSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(3, "El asunto es muy corto."),
  description: z.string().min(10, "La descripción es muy corta."),
  status: z.enum(['PENDIENTE', 'EN CURSO', 'EN ESPERA', 'COMPLETADO']),
  priority: z.enum(['BAJA', 'MEDIA', 'ALTA', 'URGENTE']),
  taskType: z.string().optional(),
  assigneeId: z.string().nullable().optional(),
  reporterId: z.string().optional(),
  assetId: z.string().nullable().optional(),
  peripheralSerial: z.string().nullable().optional(),
  createdAt: dateOrString,
  updatedAt: dateOrString,
  startDate: dateOrString,
  endDate: dateOrString,
  resolutionDetails: z.string().optional().nullable(),
  history: z.array(z.any()).optional(),
  regional: z.string().optional(),
  municipio: z.string().optional(),
});
export type TaskData = z.infer<typeof TaskSchema>;

export const ViaticoItemSchema = z.object({
  fechaSalida: dateOrString,
  fechaRetorno: dateOrString,
  origen: z.string().min(1, "El origen es requerido."),
  destino: z.string().min(1, "El destino es requerido."),
  transporteIntermunicipal: z.number().optional(),
  transporteUrbano: z.number().optional(),
  viaticoPernoctado: z.number().optional(),
  viaticosSinPernotar: z.number().optional(),
  alimentacion: z.number().optional(),
  aplicaHotel: z.boolean().optional(),
  aplicaAlimentacion: z.boolean().optional(),
  aplicaTransporte: z.boolean().optional(),
  aplicaViaticoSinPernotar: z.boolean().optional(),
  aplicaTransporteAereo: z.boolean().optional(),
});

export const ViaticosDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  fecha: dateOrString,
  nombreTrabajador: z.string().min(1, 'El nombre es requerido.'),
  documentoIdentidad: z.string().min(1, 'El documento es requerido.'),
  cargo: z.string().min(1, 'El cargo es requerido.'),
  dependencia: z.string().min(1, 'La dependencia es requerida.'),
  nombreSuperior: z.string().min(1, 'El nombre del superior es requerido.'),
  cargoSuperior: z.string().min(1, 'El cargo del superior es requerido.'),
  ciudadMunicipio: z.string().min(1, 'La ciudad es requerida.'),
  regional: z.string().min(1, 'La regional es requerida.'),
  descripcion: z.string().min(1, 'La descripción es requerida.'),
  items: z.array(ViaticoItemSchema).min(1, "Debe haber al menos un tramo en el itinerario."),
  valorEnLetras: z.string(),
  status: z.enum(['Pendiente', 'Aprobado por Lider', 'Aprobado por Gerencia', 'Rechazado', 'Programado', 'Pagado', 'Anulado', 'Aprobado (Pendiente)']).optional(),
  firmaSolicitanteNombre: z.string(),
  firmaSolicitanteFirma: z.string().min(1, 'La firma es requerida'),
  rejectionReason: z.string().optional(),
  aprobadoPorLiderNombre: z.string().optional(),
  aprobadoPorGerenciaNombre: z.string().optional(),
  programadoPorNombre: z.string().optional(),
  pagadoPorNombre: z.string().optional(),
  anuladoPorNombre: z.string().optional(),
  fechaAprobadoLider: dateOrString,
  fechaAprobadoGerencia: dateOrString,
  fechaProgramado: dateOrString,
  fechaPagado: dateOrString,
  fechaAnulado: dateOrString,
  fechaCreacion: dateOrString,
  fechaProgramadaPago: dateOrString,
  equipoSerial: z.string().optional(),
  firmaAutorizaFirma: z.string().optional(),
  firmaAutorizaNombre: z.string().optional(),
  sourceTaskId: z.string().optional(),
});
export type ViaticosData = z.infer<typeof ViaticosDataSchema>;


export const OtrosDispositivosEnum = ["cargador", "mouse", "teclado", "base", "maletin", "candado", "guaya"] as const;
export const EscenarioPrestamoEnum = ["evento", "reemplazo", "viaje", "trabajoCasa", "apoyo", "otro"] as const;

export const PrestamoEquipoDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  fechaSolicitud: dateOrString,
  fechaPrestamo: dateOrString,
  fechaDevolucion: dateOrString,
  fechaInicio: dateOrString,
  fechaFin: dateOrString,
  usuarioSolicitante: z.string().min(1, 'Campo requerido'),
  cargo: z.string().min(1, 'Campo requerido'),
  usuarioResponsable: z.string().min(1, 'Campo requerido'),
  area: z.string().min(1, 'Campo requerido'),
  sede: z.string().min(1, 'Campo requerido'),
  regional: z.string().min(1, 'Campo requerido'),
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
  otrosDispositivos: z.record(z.enum(OtrosDispositivosEnum), z.boolean().optional()).optional(),
  escenarioPrestamo: z.record(z.enum(EscenarioPrestamoEnum), z.boolean().optional()).optional(),
  datosFuncionario: z.object({
    entrega: z.object({
      nombre: z.string().optional(),
      firma: z.string().optional(),
    }).optional(),
    recibe: z.object({
      nombre: z.string().optional(),
      firma: z.string().optional(),
    }).optional(),
  }).optional(),
  status: z.enum(['Pendiente', 'Aprobado', 'Rechazado', 'Entregado', 'Devuelto']).default('Pendiente'),
  motivoRechazo: z.string().optional(),
  equiposEntregados: z.array(z.object({
    tipo: z.string(),
    marca: z.string(),
    modelo: z.string(),
    serial: z.string(),
    placa: z.string(),
  })).optional(),
  aprobadoPorNombre: z.string().optional(),
  aprobadoPorFirma: z.string().optional(),
  entregaFirma: z.string().optional(),
  devueltoPorNombre: z.string().optional(),
  devueltoPorCedula: z.string().optional(),
  devolucionFirma: z.string().optional(),
  recibidoPorNombre: z.string().optional(),
  recibidoPorFirma: z.string().optional(),
  fechaAprobacion: dateOrString,
  equipoEntregadoSerial: z.string().optional(),
  solicitanteCedula: z.string().optional(),
  solicitanteCargo: z.string().optional(),
  justificacion: z.string().optional(),
  fechaCreacion: dateOrString,
  solicitanteNombre: z.string().optional(),
});
export type PrestamoEquipoData = z.infer<typeof PrestamoEquipoDataSchema>;

export const TelepresenciaRoomEnum = ["SALA_TI", "SALA_GERENCIA", "SALA_MAGANGUE", "SALA_EL_CARMEN", "SALA_RONDA_REAL", "SALA_CONCEPCION", "SALA_BARRANQUILLA", "SALA_SANTA_MARTA", "SALA_SINCELEJO", "SALA_MONTERIA", "OTRA", "TODAS"] as const;
export const TelepresenciaEventSchema = z.object({
    title: z.string().min(1, 'El título es requerido'),
    observation: z.string().optional(),
    start: z.date({ required_error: "La fecha y hora de inicio son requeridas." }),
    end: z.date({ required_error: "La fecha y hora de fin son requeridas." }),
    rooms: z.array(z.enum(TelepresenciaRoomEnum)).min(1, 'Debe seleccionar al menos una sala.'),
    user: z.string().email(),
});
export type TelepresenciaEventData = z.infer<typeof TelepresenciaEventSchema>;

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

export const PlantaPersonalSchema = z.object({
  id: z.string().optional(),
  identificacion: z.string().min(1, 'Identificación es requerida.'),
  nombres: z.string().min(1, 'Nombres son requeridos.'),
  apellidos: z.string().min(1, 'Apellidos son requeridos.'),
  descripcion_cargo: z.string().optional(),
  nombre_centro_costo: z.string().optional(),
  correo: z.string().email('Email inválido.').optional(),
  createdAt: dateOrString,
});
export type PlantaPersonalData = z.infer<typeof PlantaPersonalSchema>;

export const SupplierSchema = z.object({
  id: z.string().optional(),
  nombre: z.string().min(3, "El nombre es requerido."),
  nit: z.string().optional(),
  direccion: z.string().optional(),
  ciudad: z.string().optional(),
  telefono: z.string().optional(),
  email: z.string().email("Correo inválido.").optional().or(z.literal('')),
  contacto: z.string().optional(),
});
export type SupplierData = z.infer<typeof SupplierSchema>;

export const StockMovementSchema = z.object({
  id: z.string().optional(),
  productId: z.string().min(1, "Debe seleccionar un producto."),
  type: z.enum(['in', 'out']),
  quantity: z.coerce.number().min(1, 'La cantidad debe ser al menos 1.'),
  date: z.string(),
  supplier: z.string().optional(),
  numeroFactura: z.string().optional(),
  precioCompra: z.coerce.number().optional(),
  valorTotal: z.coerce.number().optional(),
  observaciones: z.string().optional(),
  bodegaId: z.string().optional(),
  responsable: z.string().optional(),
  assetId: z.string().optional(),
}).superRefine((data, ctx) => {
    if (data.type === 'in' && data.supplier !== 'Laboratorio (Recuperado)') {
        if (!data.supplier?.trim()) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "El proveedor es requerido para las entradas.",
                path: ["supplier"],
            });
        }
        if (!data.numeroFactura?.trim()) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "El número de factura es requerido para las entradas.",
                path: ["numeroFactura"],
            });
        }
    }
});
export type StockMovementData = z.infer<typeof StockMovementSchema>;

export const SolicitudBodegaItemSchema = z.object({
  itemId: z.string(),
  itemName: z.string(),
  cantidadSolicitada: z.number().min(1),
  cantidadAprobada: z.number().optional(),
});
export type SolicitudBodegaItem = z.infer<typeof SolicitudBodegaItemSchema>;

export const SolicitudBodegaSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  solicitanteId: z.string(),
  solicitanteNombre: z.string(),
  regional: z.string(),
  centroCosto: z.string().optional(),
  estado: z.enum(['Pendiente', 'Aprobada', 'Rechazada', 'Entregada']),
  fechaSolicitud: dateOrString,
  fechaDecision: dateOrString,
  aprobadoPor: z.string().optional(),
  observacionesSolicitante: z.string().optional(),
  observacionesAprobador: z.string().optional(),
  items: z.array(SolicitudBodegaItemSchema).min(1, "Debe solicitar al menos un artículo."),
});
export type SolicitudBodegaData = z.infer<typeof SolicitudBodegaSchema>;

export const SatisfaccionMantenimientoSchema = z.object({
  actaId: z.string(),
  actaConsecutivo: z.string(),
  resuelto: z.enum(['si', 'no', 'sin_respuesta']),
  tiempoRespuesta: z.enum(['si', 'no', 'sin_respuesta']),
  calidad: z.number().min(0).max(5).nullable(),
  comentarios: z.string().optional(),
  fechaCreacion: dateOrString,
});
export type SatisfaccionMantenimientoData = z.infer<typeof SatisfaccionMantenimientoSchema>;

export const UserCourseProgressSchema = z.object({
    userId: z.string(),
    completedLessons: z.array(z.string()),
});
export type UserCourseProgressData = z.infer<typeof UserCourseProgressSchema>;

export const EncuestaPreguntaSchema = z.object({
    id: z.string().optional(),
    texto: z.string().min(1, 'El texto no puede estar vacío.'),
    aplicativo: z.string().optional(),
    categoria: z.enum(['Servicio', 'Aplicativo', 'Infraestructura']),
    semestre: z.string().min(1, 'El semestre es requerido.'),
    activa: z.boolean().default(true),
    createdAt: dateOrString,
});
export type EncuestaPreguntaData = z.infer<typeof EncuestaPreguntaSchema>;

export const MantenimientoProgramadoObjectSchema = z.object({
    id: z.string().optional(),
    title: z.string(),
    startDate: dateOrString,
    endDate: dateOrString,
    status: z.string(),
    observaciones: z.string().optional(),
    municipio: z.string(),
    regional: z.string().optional(),
    createdAt: dateOrString,
});
export type MantenimientoProgramadoData = z.infer<typeof MantenimientoProgramadoObjectSchema>;

const PresentationSectionSchema = z.object({
  title: z.string().min(1, "El título de la sección es requerido."),
  content: z.string().min(1, "El contenido de la sección es requerido."),
  imageSrc: z.string().url().optional().or(z.literal('')),
});

export const TutorialSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "El título es requerido."),
  slug: z.string().min(1, "La URL (slug) es requerida."),
  description: z.string().min(1, "La descripción es requerida."),
  steps: z.array(PresentationSectionSchema),
  notes: z.string().optional(),
  createdAt: dateOrString,
});
export type TutorialData = z.infer<typeof TutorialSchema>;

export const DocumentoSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "El título es requerido."),
  slug: z.string().min(1, "La URL (slug) es requerida."),
  description: z.string().min(1, "La descripción es requerida."),
  content: z.string().min(1, "El contenido es requerido."),
  tags: z.array(z.string()).optional(),
  createdAt: dateOrString,
});
export type DocumentoData = z.infer<typeof DocumentoSchema>;

// Schemas for AI Flows
export const AnalyzeEquipmentInputSchema = z.object({
  nombre: z.string(),
  serial: z.string(),
  sede: z.string(),
  area: z.string(),
  usuario: z.string(),
});
export type AnalyzeEquipmentInput = z.infer<typeof AnalyzeEquipmentInputSchema>;
export const AnalyzeEquipmentOutputSchema = z.string();
export type AnalyzeEquipmentOutput = z.infer<typeof AnalyzeEquipmentOutputSchema>;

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
  script: z.string(),
  keyPoints: z.array(z.string()),
});
export type GenerateSupportResponseOutput = z.infer<typeof GenerateSupportResponseOutputSchema>;

export const MaintenancePlanInputSchema = z.object({
    municipio: z.string(),
    equipment: z.array(
        z.object({
            id: z.string(),
            nombreEquipo: z.string(),
            usuarioAsignado: z.string().optional(),
            ubicacion: z.string().optional(),
            serial: z.string().optional(),
        })
    ),
});
export type MaintenancePlanInput = z.infer<typeof MaintenancePlanInputSchema>;

export const MaintenancePlanSchema = z.object({
    title: z.string(),
    summary: z.string(),
    tasks: z.array(z.string()),
});
export type MaintenancePlan = z.infer<typeof MaintenancePlanSchema>;

export const KnowledgeBaseInputSchema = z.object({
    query: z.string(),
    documentContent: z.string().optional(),
});
export type KnowledgeBaseInput = z.infer<typeof KnowledgeBaseInputSchema>;
export const KnowledgeBaseOutputSchema = z.string();
export type KnowledgeBaseOutput = z.infer<typeof KnowledgeBaseOutputSchema>;


export const BodegaItemSchema = z.object({
  id: z.string().optional(),
  nombre: z.string().min(1, "El nombre es requerido."),
  categoria: z.enum(["Papelería", "Aseo", "Cafetería", "Otros"]),
  stock: z.coerce.number().min(0, "El stock no puede ser negativo."),
  unidadMedida: z.enum(["Unidad", "Caja", "Paquete", "Rollo", "Litro"]),
  bodegaId: z.string().min(1, "La bodega es requerida."),
  lastUpdated: z.string().optional(),
  precioUnitario: z.coerce.number().optional(),
});
export type BodegaItemData = z.infer<typeof BodegaItemSchema>;
