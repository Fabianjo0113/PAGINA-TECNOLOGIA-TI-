

import { z } from 'zod';
import { Timestamp } from 'firebase/firestore';

const dateOrString = z.union([z.date(), z.string(), z.instanceof(Timestamp)]).optional();

export const equipoMarcas = ['HP', 'DELL', 'LENOVO', 'ASUS', 'ACER', 'APPLE', 'SAMSUNG', 'LG', 'MICROSOFT', 'TOSHIBA', 'SONY', 'OTRO'];
export const equipoTipos = ['ESCRITORIO', 'LAPTOP', 'TODO EN UNO', 'MONITOR', 'IMPRESORA', 'ESCANER', 'OTRO'];
export const equipoEstados = ['Activo', 'En Bodega', 'En Reparación', 'De Baja', 'En Tránsito', 'Asignado'];
export const sistemaOperativoOptions = ["WINDOWS 11 PRO", "WINDOWS 11 HOME", "WINDOWS 10 PRO", "WINDOWS 10 HOME", "MACOS", "LINUX", "OTRO"];
export const processorOptions = ["Intel Core i9", "Intel Core i7", "Intel Core i5", "Intel Core i3", "AMD Ryzen 9", "AMD Ryzen 7", "AMD Ryzen 5", "AMD Ryzen 3", "OTRO"];
export const memoryOptions = ["4GB", "8GB", "12GB", "16GB", "32GB", "64GB", "OTRO"];

export const ComponentesEnum = [
    "CPU", "RAM", "DISCO", "FUENTE", "TECLADO", "MOUSE", "MONITOR"
];

export function sanitizeTaskKey(task: string): string {
    return task.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();
}


export const SolicitudBodegaItemSchema = z.object({
  itemId: z.string(),
  itemName: z.string(),
  cantidadSolicitada: z.number(),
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
    equipmentIds: z.array(z.string()).optional(),
});
export type MantenimientoProgramadoData = z.infer<typeof MantenimientoProgramadoObjectSchema>;

export const SaveMantenimientoProgramadoSchema = z.object({
    title: z.string(),
    startDate: dateOrString,
    endDate: dateOrString,
    status: z.string(),
    observaciones: z.string().optional(),
    municipio: z.string(),
    regional: z.string().optional(),
    equipmentIds: z.array(z.string()).optional(),
});
export type SaveMantenimientoProgramadoData = z.infer<typeof SaveMantenimientoProgramadoSchema>;


const PresentationSectionSchema = z.object({
  title: z.string().min(1, "El título de la sección es requerido."),
  content: z.string().min(1, "El contenido de la sección es requerido."),
});

export const TutorialStepSchema = z.object({
  title: z.string().min(1, "El título del paso es requerido."),
  content: z.string().min(1, "El contenido del paso es requerido."),
  imageSrc: z.string().url("Debe ser una URL de imagen válida.").or(z.literal('')),
});

export const TutorialSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "El título es requerido."),
  slug: z.string().min(1, "La URL (slug) es requerida."),
  description: z.string().min(1, "La descripción es requerida."),
  steps: z.array(TutorialStepSchema),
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


export const KnowledgeBaseInputSchema = z.object({
    query: z.string(),
    documentContent: z.string().optional(),
});
export type KnowledgeBaseInput = z.infer<typeof KnowledgeBaseInputSchema>;

export const KnowledgeBaseOutputSchema = z.string();
export type KnowledgeBaseOutput = z.infer<typeof KnowledgeBaseOutputSchema>;


export const MaintenancePlanInputSchema = z.object({
    municipio: z.string(),
    equipment: z.array(z.object({
        id: z.string(),
        nombreEquipo: z.string(),
        usuarioAsignado: z.string(),
        ubicacion: z.string(),
        serial: z.string(),
    })),
});
export type MaintenancePlanInput = z.infer<typeof MaintenancePlanInputSchema>;

export const MaintenancePlanSchema = z.object({
    title: z.string(),
    summary: z.string(),
    tasks: z.array(z.string()),
});
export type MaintenancePlan = z.infer<typeof MaintenancePlanSchema>;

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
  nombre: z.string().optional(), // Legacy, use nombreEquipo
  nombreEquipo: z.string().min(1, 'El nombre del equipo es requerido.'),
  serial: z.string().optional(),
  placa: z.string().optional(),
  tipo: z.string().optional(),
  marca: z.string().optional(),
  modelo: z.string().optional(),
  estado: z.string().optional(),
  usuarioAsignado: z.string().optional(),
  cedula: z.string().optional(),
  ubicacion: z.string().optional(),
  regional: z.string().optional(),
  area: z.string().optional(),
  padreId: z.string().nullable().optional(),
  dispositivosAdicionales: z.array(DispositivoAdicionalSchema).optional(),
  
  // Specs
  processorType: z.string().optional(),
  memoria: z.string().optional(),
  discoDuro: z.string().optional(),
  sistemaOperativo: z.string().optional(),
  ip: z.string().optional(),
  macAddress: z.string().optional(),

  // Control
  fechaCompra: dateOrString.optional(),
  fechaGarantia: dateOrString.optional(),
  
  // Mobile data
  imei: z.string().optional(),
  pin: z.string().optional(),
  correo_asociado: z.string().optional(),
  
  // Tracking
  ultimoLogin: dateOrString.optional(),
  ultimoArranque: dateOrString.optional(),
  ultimoEscaneo: dateOrString.optional(),
  fechaInstalacion: dateOrString.optional(),

  // Other
  observaciones: z.string().optional(),
  fotoUrl: z.string().url().optional().or(z.literal('')),
  fechaEvidencia: dateOrString.optional(),
  activoFijo: z.string().optional(),
  email: z.string().optional(),

  // Stock/Store related (for dual-purpose items)
  stock: z.number().optional(),
  price: z.number().optional(),
  purchasePrice: z.number().optional(),
  category: z.string().optional(),
  condition: z.string().optional(),
  origen: z.string().optional(),
  codigo: z.string().optional(),

  // Timestamps
  createdAt: dateOrString.optional(),
  updatedAt: dateOrString.optional(),
  lastMaintenanceDate: dateOrString.optional(),
});

export type InventarioEquipoData = z.infer<typeof InventarioEquipoSchema>;

export const PartialInventarioEquipoSchema = InventarioEquipoSchema.partial();

export const hardwareSoftwareTasksList = [
  'MANTENIMIENTO GENERAL (SOPLADO DE COMPONENTES DE HARDWARE)',
  'COMPROBACION DE CONEXION DE PERIFERICOS',
  'COMPROBACION DE ESTADO DE PERIFERICOS',
  'VERIFICACIÓN DEL SISTEMA OPERATIVO',
  'VERIFICACIÓN DE ACTUALIZACIONES DEL SISTEMA OPERATIVO',
  'ELIMINACIÓN DE ARCHIVOS TEMPORALES',
  'DESFRAGMENTACIÓN DE DISCO DURO',
  'COMPROBACIÓN DE ESPACIO LIBRE EN EL DISCO',
  'COMPROBACION DEL ESTADO DEL ANTIVIRUS',
  'VERIFICACIÓN DE ACTUALIZACIÓN DEL ANTIVIRUS',
  'ESCANEO DE ANTIVIRUS (ANALISIS RAPIDO)',
  'VERIFICACIÓN DE ESTADO DE FIREWALL',
  'BORRADO HISTORIAL DE NAVEGACIÓN',
  'VERIFICACIÓN DE SOFTWARE NO AUTORIZADO',
  'INSTALACIÓN O ACTUALIZACIÓN DE APLICATIVOS O SOFTWARE',
  'INSTALACIÓN DE SOFTWARE DE ESCRITORIO REMOTO',
  'COMPROBACION DE ESCRITORIO REMOTO',
  'COMPROBACION DEL NAVEGADOR WEB',
  'INVENTARIO DE HADWARE Y SOFTWARE',
  'COMPROBACIÓN Y ACTUALIZACIÓN DE DATOS DEL EQUIPO'
];

export const conectividadTasksList = [
  'COMPROBACIÓN DE CONEXIÓN A LA RED DE DATOS',
  'COMPROBACIÓN DE VELOCIDAD DE INTERNET',
  'COMPROBACIÓN DE ACCESO A APLICATIVOS EN LA RED',
  'VERIFICACIÓN DE ACCESO A INTRANET',
  'VERIFICACIÓN DE ACCESO A CARPETAS COMPARTIDAS',
  'COMPROBACIÓN DEL SERVICIO DE IMPRESIÓN'
];

export const capacitacionTasksList = [
  'CAPACITACIÓN Y ORIENTACIÓN EN EL USO DE HERRAMIENTAS Y APLICATIVOS MUTUAL SER EPS',
  'CAPACITACIÓN Y ORIENTACIÓN EN EL MANEJO DE LOS EQUIPOS DE COMPUTO',
  'SENSIBILIZACIÓN DEL BUEN USO DEL CORREO INSTITUCIONAL'
];

export const evidenciasTasksList = [
  'FOTOGRAFIA DEL ANTES DE REALIZAR EL MANTENIMIENTO',
  'FOTOGRAFIA DEL DESPUES DE REALIZAR EL MANTENIMIENTO',
  'FOTOGRAFIA DEL SERIAL DEL EQUIPO',
  'FOTOGRAFIA DEL STICKER DEL EQUIPO',
  'FOTOGRAFIA DEL USUARIO CON EL EQUIPO'
];

const EquipoEnActaSchema = z.object({
  tipo: z.string().min(1, 'El tipo es requerido.'),
  marca: z.string().optional(),
  modelo: z.string().optional(),
  serial: z.string().optional(),
  placa: z.string().optional(),
});

const TaskCheckSchema = z.object({
  aplica: z.boolean().optional(),
  noAplica: z.boolean().optional(),
});

const generateTaskRecord = (tasks: string[]) => {
    const shape: Record<string, typeof TaskCheckSchema> = {};
    tasks.forEach(task => {
        shape[sanitizeTaskKey(task)] = TaskCheckSchema;
    });
    return z.record(z.string(), TaskCheckSchema).optional();
};

export const ActaDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  fechaMantenimiento: dateOrString,
  semestre: z.string().optional(),
  nombreUsuario: z.string().min(1, "El nombre del usuario es requerido."),
  cedula: z.string().min(1, "La cédula es requerida."),
  cargo: z.string().optional(),
  nivel: z.string().optional(),
  sede: z.string().min(1, "La sede es requerida."),
  piso: z.string().optional(),
  tel: z.string().optional(),
  novedadEncontrada: z.string().optional(),
  observaciones: z.string().optional(),
  status: z.enum(['Borrador', 'Finalizado']),
  
  equipos: z.array(EquipoEnActaSchema).min(1, 'Debe haber al menos un equipo.'),
  
  componentes: z.record(z.boolean()).optional(),

  hardwareSoftwareTasks: generateTaskRecord(hardwareSoftwareTasksList),
  conectividadTasks: generateTaskRecord(conectividadTasksList),
  capacitacionTasks: generateTaskRecord(capacitacionTasksList),
  evidenciasTasks: generateTaskRecord(evidenciasTasksList),

  firmaRecibiNombre: z.string().optional(),
  firmaRecibiFirma: z.string().optional(),
  firmaEntregaNombre: z.string().optional(),
  firmaEntregaFirma: z.string().optional(),
  
  fechaCreacion: dateOrString,
  sourceTaskId: z.string().optional(),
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
        }).optional()
    }).optional(),
    objetivo: z.string().optional(),
    observaciones: z.string().optional(),
    softwareInstalado: z.array(z.string()).optional(),
    retiro: z.object({
        condicion: z.enum(["Operativo", "Con fallas", "Irreparable"]).optional(),
        backup: z.boolean().optional(),
        observacionesTecnico: z.string().optional(),
        devolucion: z.record(z.boolean()).optional(),
    }).optional(),
    depreciacion: z.object({
        fechaCompra: z.string().optional(),
        aniosUso: z.number().optional(),
    }).optional(),
    valorEquipo: z.number().optional(),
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
        checklist: z.record(z.boolean()).optional(),
    }).optional(),
    firmas: z.object({
        fechaEntrega: dateOrString,
        fechaFirma: dateOrString,
        soporteURL: z.string().optional(),
        colaboradorURL: z.string().optional(),
        soporteOrigenURL: z.string().optional(),
        soporteDestinoURL: z.string().optional(),
        nuevoResponsableURL: z.string().optional(),
    }).optional(),
    datosFuncionario: z.object({
        entrega: z.object({
            nombre: z.string().optional(),
            cargo: z.string().optional(),
            firmaURL: z.string().optional(),
        }).optional(),
        recibe: z.object({
            nombre: z.string().optional(),
            cargo: z.string().optional(),
            firmaURL: z.string().optional(),
        }).optional(),
    }).optional(),
    estado: z.string().optional(),
});
export type EntregaRetiroActaData = z.infer<typeof EntregaRetiroActaDataSchema>;

export const TaskSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, 'El título es requerido.'),
  description: z.string().optional(),
  status: z.enum(['PENDIENTE', 'EN CURSO', 'EN ESPERA', 'COMPLETADO']),
  priority: z.enum(['BAJA', 'MEDIA', 'ALTA', 'URGENTE']),
  assigneeId: z.string().nullable().optional(),
  reporterId: z.string().optional(),
  assetId: z.string().nullable().optional(),
  resolutionDetails: z.string().optional(),
  history: z.array(z.object({
    timestamp: dateOrString,
    userId: z.string(),
    userName: z.string(),
    action: z.string(),
    details: z.string(),
  })).optional(),
  createdAt: dateOrString,
  updatedAt: dateOrString,
  dueDate: dateOrString,
  // New fields for maintenance tasks
  taskType: z.string().optional(),
  municipio: z.string().optional(),
  regional: z.string().optional(),
  startDate: dateOrString,
  endDate: dateOrString,
  peripheralSerial: z.string().nullable().optional(),
});
export type TaskData = z.infer<typeof TaskSchema>;

export const ViaticoItemSchema = z.object({
    fechaSalida: dateOrString.optional(),
    fechaRetorno: dateOrString.optional(),
    origen: z.string().optional(),
    destino: z.string().min(1, "El destino es requerido."),
    transporteIntermunicipal: z.number().optional().default(0),
    transporteUrbano: z.number().optional().default(0),
    viaticoPernoctado: z.number().optional().default(0),
    viaticosSinPernotar: z.number().optional().default(0),
    alimentacion: z.number().optional().default(0),
    aplicaHotel: z.boolean().optional().default(false),
    aplicaAlimentacion: z.boolean().optional().default(false),
    aplicaTransporte: z.boolean().optional().default(false),
    aplicaViaticoSinPernotar: z.boolean().optional().default(false),
    aplicaTransporteAereo: z.boolean().optional().default(false),
});
export type ViaticoItem = z.infer<typeof ViaticoItemSchema>;

export const ViaticosDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  fecha: dateOrString.refine(val => val !== undefined, { message: "La fecha es requerida." }),
  nombreTrabajador: z.string().min(1, 'El nombre es requerido.'),
  documentoIdentidad: z.string().min(1, 'El documento es requerido.'),
  cargo: z.string().min(1, 'El cargo es requerido.'),
  dependencia: z.string().min(1, 'La dependencia es requerida.'),
  nombreSuperior: z.string().min(1, 'El nombre del superior es requerido.'),
  cargoSuperior: z.string().min(1, 'El cargo del superior es requerido.'),
  ciudadMunicipio: z.string().min(1, 'La ciudad/municipio es requerida.'),
  regional: z.string().min(1, 'La regional es requerida.'),
  descripcion: z.string().min(1, 'La descripción es requerida.'),
  items: z.array(ViaticoItemSchema).min(1, "Debe haber al menos un item en el itinerario."),
  valorEnLetras: z.string().min(1, 'El valor en letras es requerido.'),
  status: z.enum(['Pendiente', 'Aprobado por Lider', 'Aprobado por Gerencia', 'Rechazado', 'Programado', 'Pagado', 'Anulado', 'Aprobado (Pendiente)']).optional().default('Pendiente'),
  sourceTaskId: z.string().optional(),
  createdAt: dateOrString,
  equipoSerial: z.string().optional(),
  horaEvento: z.string().optional(),

  // Signatures and approvals
  firmaSolicitanteNombre: z.string().optional(),
  firmaSolicitanteFirma: z.string().optional(),
  firmaAutorizaFirma: z.string().optional(),
  firmaAutorizaNombre: z.string().optional(),
  aprobadoPorLiderNombre: z.string().optional(),
  aprobadoPorLiderFirma: z.string().optional(),
  fechaAprobadoLider: dateOrString,
  aprobadoPorGerenciaNombre: z.string().optional(),
  aprobadoPorGerenciaFirma: z.string().optional(),
  fechaAprobadoGerencia: dateOrString,
  programadoPorNombre: z.string().optional(),
  fechaProgramado: dateOrString,
  fechaProgramadaPago: dateOrString,
  pagadoPorNombre: z.string().optional(),
  fechaPagado: dateOrString,
  rejectionReason: z.string().optional(),
  anuladoPorNombre: z.string().optional(),
  fechaAnulado: dateOrString,
});
export type ViaticosData = z.infer<typeof ViaticosDataSchema>;


export const UserProfileSchema = z.object({
  id: z.string().optional(),
  email: z.string().email(),
  displayName: z.string().nullable().optional(),
  photoURL: z.string().url().or(z.literal('')).nullable().optional(),
  firstName: z.string().nullable().optional(),
  lastName: z.string().nullable().optional(),
  role: z.array(z.string()).optional(),
  individualPermissions: z.array(z.string()).optional(),
  cargo: z.string().nullable().optional(),
  regional: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  dependencia: z.string().nullable().optional(),
  nombreSuperior: z.string().nullable().optional(),
  cargoSuperior: z.string().nullable().optional(),
  documentoIdentidad: z.string().nullable().optional(),
  phoneNumber: z.string().nullable().optional(),
  createdAt: dateOrString,
});
export type UserProfileData = z.infer<typeof UserProfileSchema>;

export const RoleSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  permissions: z.array(z.string()),
});
export type RoleData = z.infer<typeof RoleSchema>;

export const PermissionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
});
export type Permission = z.infer<typeof PermissionSchema>;

export const PlantaPersonalSchema = z.object({
  id: z.string().optional(),
  identificacion: z.string().min(1, 'La identificación es requerida.'),
  nombres: z.string().min(1, 'El nombre es requerido.'),
  apellidos: z.string().min(1, 'El apellido es requerido.'),
  descripcion_cargo: z.string().optional(),
  nombre_centro_costo: z.string().optional(),
  correo: z.string().email('Correo inválido.').optional().or(z.literal('')),
  createdAt: dateOrString,
});
export type PlantaPersonalData = z.infer<typeof PlantaPersonalSchema>;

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

export const RemisionElementoSchema = z.object({
    inventarioId: z.string().optional(),
    serial: z.string(),
    descripcion: z.string(),
    cantidad: z.number().int().positive(),
});

export const RemisionDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  fechaSolicitud: dateOrString,
  origen: z.string().min(1, "El origen es requerido."),
  destino: z.string().min(1, "El destino es requerido."),
  tiposItems: z.object({
    equipos: z.boolean().optional(),
    facturas: z.boolean().optional(),
    otros: z.boolean().optional(),
  }),
  elementos: z.array(RemisionElementoSchema).min(1, "Debe agregar al menos un elemento."),
  observaciones: z.string().optional(),
  estado: z.enum(['Pendiente', 'Recibido']),
  // Entrega
  entregaNombre: z.string().min(1, "El nombre de quien entrega es requerido."),
  entregaCC: z.string().optional(),
  entregaFirma: z.string().min(1, "La firma de quien entrega es requerida."),
  // Recibe
  recibeNombre: z.string().optional(),
  recibeCC: z.string().optional(),
  recibeFirma: z.string().optional(),
});
export type RemisionData = z.infer<typeof RemisionDataSchema>;


export const PrestamoEquipoSchema = z.object({
  tipo: z.string(),
  selected: z.boolean(),
  cantidad: z.number().optional(),
  accesorios: z.string().optional(),
});

export const OtrosDispositivosEnum = [
  'dDuro', 'memoria', 'ddExt', 'memoriaUsb', 'maletin', 'guaya', 'adaptador', 'dokinq', 'baseDisipadora', 'cuales', 'serial'
] as const;

export const EscenarioPrestamoEnum = [
  'trabajoEnCasa', 'remoto', 'evento', 'viaje', 'reemplazo', 'capacitacion', 'otro'
] as const;

export const PrestamoEquipoDataSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  fechaSolicitud: dateOrString,
  fechaPrestamo: dateOrString,
  fechaDevolucion: dateOrString,
  usuarioSolicitante: z.string().min(1, "El nombre del solicitante es requerido."),
  cargo: z.string().optional(),
  usuarioResponsable: z.string().min(1, "El nombre del responsable es requerido."),
  area: z.string().optional(),
  sede: z.string().optional(),
  regional: z.string().optional(),
  puesto: z.string().optional(),
  piso: z.string().optional(),
  tel: z.string().optional(),
  casoZonaTic: z.string().optional(),
  observacionesPrestamo: z.string().optional(),
  observacionesDevolucion: z.string().optional(),
  equipos: z.array(PrestamoEquipoSchema),
  equiposEntregados: z.array(z.object({
    tipo: z.string(),
    marca: z.string(),
    modelo: z.string(),
    serial: z.string(),
    placa: z.string(),
  })).optional(),
  equipoEntregadoSerial: z.string().optional(),
  otrosDispositivos: z.record(z.union([z.boolean(), z.string()])).optional(),
  escenarioPrestamo: z.record(z.boolean()).optional(),
  datosFuncionario: z.object({
    entrega: z.object({ nombre: z.string().optional(), firmaURL: z.string().optional() }).optional(),
    recibe: z.object({ nombre: z.string().optional(), firmaURL: z.string().optional() }).optional(),
  }).optional(),
  status: z.enum(['Pendiente', 'Aprobado', 'Rechazado', 'Entregado', 'Devuelto']),
  rejectionReason: z.string().optional(),
  justificacion: z.string().optional(),
  
  // New granular fields
  fechaInicio: dateOrString,
  fechaFin: dateOrString,
  solicitanteNombre: z.string().optional(),
  solicitanteCedula: z.string().optional(),
  nombreSuperior: z.string().optional(),
});
export type PrestamoEquipoData = z.infer<typeof PrestamoEquipoDataSchema>;


export const ProductSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "El nombre es requerido."),
  description: z.string().optional(),
  price: z.coerce.number().min(0, "El precio no puede ser negativo."),
  purchasePrice: z.coerce.number().optional(),
  stock: z.coerce.number().int().min(0, "El stock no puede ser negativo."),
  category: z.string().optional(),
  condition: z.string(),
  imageUrls: z.array(z.string().url("Debe ser una URL válida.").or(z.literal(''))).optional(),
  origen: z.string().optional(),
  codigo: z.string().optional(),
  createdAt: dateOrString,
});
export type ProductData = z.infer<typeof ProductSchema>;

export const OrderItemSchema = z.object({
    id: z.string(),
    name: z.string(),
    price: z.number(),
    quantity: z.number(),
    imageUrl: z.string().optional(),
});

export const OrderSchema = z.object({
  id: z.string().optional(),
  userId: z.string().optional(),
  userEmail: z.string().email(),
  orderNumber: z.string().optional(),
  items: z.array(OrderItemSchema),
  totalPrice: z.number(),
  status: z.enum(['pending', 'processing', 'shipped', 'delivered', 'cancelled']).default('pending'),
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
  zonaticCaseNumber: z.string().min(1, "El número de caso de Zonatic es requerido."),
  cancellationReason: z.string().optional(),
  sourceTaskId: z.string().optional(),
  sourceAssetId: z.string().optional(),
  createdAt: dateOrString,
});
export type OrderData = z.infer<typeof OrderSchema>;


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


export const TechnicianLocationSchema = z.object({
    lat: z.number(),
    lng: z.number(),
    timestamp: z.date(),
    name: z.string(),
});
export type TechnicianLocation = z.infer<typeof TechnicianLocationSchema>;


export const BodegaItemSchema = z.object({
  id: z.string().optional(),
  nombre: z.string().min(1, 'El nombre es requerido.'),
  categoria: z.enum(['Papelería', 'Aseo', 'Cafetería', 'Otros']),
  stock: z.coerce.number().int().min(0, "El stock no puede ser negativo."),
  unidadMedida: z.enum(['Unidad', 'Caja', 'Paquete', 'Rollo', 'Litro']),
  bodegaId: z.string().min(1, "La bodega es requerida."),
  precioUnitario: z.coerce.number().min(0).optional(),
  lastUpdated: dateOrString,
});
export type BodegaItemData = z.infer<typeof BodegaItemSchema>;

export const InventarioProductoFormSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido."),
  description: z.string().optional(),
  categoria: z.string().min(1, "La categoría es requerida."),
  codigo: z.string().optional(),
  stock: z.coerce.number().int().min(0, "El stock no puede ser negativo.").default(0),
  servitag: z.string().optional(),
  numeroActivo: z.string().optional(),
  condition: z.string(),
  imageUrls: z.array(z.string().url("Debe ser una URL válida.").or(z.literal(''))).optional(),
});
export type InventarioProductoFormValues = z.infer<typeof InventarioProductoFormSchema>;

export const StockMovementSchema = z.object({
  id: z.string().optional(),
  productId: z.string(),
  type: z.enum(['in', 'out']),
  quantity: z.number().int().positive(),
  date: dateOrString,
  observaciones: z.string().optional(),
  precioCompra: z.number().optional(), // For 'in' movements
  valorTotal: z.number().optional(), // For 'out' movements
  supplier: z.string().optional(), // For 'in' movements from purchase
  numeroFactura: z.string().optional(), // For 'in' movements from purchase
  bodegaId: z.string().optional(),
  responsable: z.string().optional(),
  assetId: z.string().optional(),
});
export type StockMovementData = z.infer<typeof StockMovementSchema>;

export const TelepresenciaRoomEnum = [
    'SALA_TI',
    'SALA_GERENCIA',
    'SALA_MAGANGUE',
    'SALA_EL_CARMEN',
    'SALA_RONDA_REAL',
    'SALA_CONCEPCION',
    'SALA_BARRANQUILLA',
    'SALA_SANTA_MARTA',
    'SALA_SINCELEJO',
    'SALA_MONTERIA',
    'OTRA',
    'TODAS',
] as const;

export const TelepresenciaEventSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "El título es requerido."),
  observation: z.string().optional(),
  start: z.date({ required_error: "La fecha y hora de inicio son requeridas." }),
  end: z.date({ required_error: "La fecha y hora de finalización son requeridas." }),
  rooms: z.array(z.enum(TelepresenciaRoomEnum)).min(1, "Debe seleccionar al menos una sala."),
  user: z.string(),
  createdAt: dateOrString,
});
export type TelepresenciaEventData = z.infer<typeof TelepresenciaEventSchema>;

export const ReembolsoGastoItemSchema = z.object({
    beneficiario: z.string().min(1, "Beneficiario es requerido."),
    nit: z.string().optional(),
    concepto: z.string().min(1, "Concepto es requerido."),
    valor: z.number().min(1, "El valor debe ser positivo."),
});
export type GastoItem = z.infer<typeof ReembolsoGastoItemSchema>;


export const ReembolsoGastoSchema = z.object({
    id: z.string().optional(),
    consecutivo: z.string().optional(),
    fecha: dateOrString,
    ciudad: z.string().min(1, "La ciudad es requerida."),
    responsable: z.string().min(1, "El responsable es requerido."),
    doc: z.string().min(1, "El documento es requerido."),
    items: z.array(ReembolsoGastoItemSchema).min(1, "Debe haber al menos un item."),
    gastosBancarios: z.number().optional(),
    valorTotal: z.number(),
    valorEnLetras: z.string().min(1, "El valor en letras es requerido."),
    aprobadoPor: z.string().min(1, "Se requiere el nombre de quien aprueba."),
    estado: z.enum(['Pendiente', 'Aprobado', 'Pagado', 'Rechazado']),
    createdAt: dateOrString,
    aprobadorNombre: z.string().optional(),
    fechaDecision: dateOrString,
    motivoRechazo: z.string().optional(),
    fechaPago: dateOrString,
});
export type ReembolsoGastoData = z.infer<typeof ReembolsoGastoSchema>;

const equipoRetiroSchema = z.object({
  placa: z.string(),
  marca: z.string(),
  sn: z.string(),
  modelo: z.string(),
});
const retiroSchema = z.object({
  condicion: z.enum(["Operativo", "Con fallas", "Irreparable"]),
  backup: z.boolean(),
  observacionesTecnico: z.string(),
  devolucion: z.object({
    mouse: z.boolean(),
    teclado: z.boolean(),
    cargador: z.boolean(),
    maletin: z.boolean(),
    base: z.boolean(),
    guaya: z.boolean(),
  })
});
const reubicacionSchema = z.object({
  origen: z.object({
    regional: z.string(),
    sede: z.string(),
    piso: z.string(),
    puesto: z.string(),
    responsable: z.string(),
  }),
  destino: z.object({
    regional: z.string(),
    sede: z.string(),
    piso: z.string(),
    puesto: z.string(),
    responsable: z.string(),
  }),
  checklist: z.object({
    mouse: z.boolean(),
    teclado: z.boolean(),
    monitor: z.boolean(),
    base: z.boolean(),
    guaya: z.boolean(),
    maletin: z.boolean(),
  }),
});
export const ActaEquipoSchema = z.object({
  id: z.string().optional(),
  consecutivo: z.string().optional(),
  tipo: z.enum(["ENTREGA", "RETIRO", "REUBICACION"]),
  noCaso: z.string(),
  fecha: z.string(),
  ubicacion: z.object({
    regional: z.string().optional(),
    sede: z.string(),
    piso: z.string(),
    puesto: z.string(),
    area: z.string(),
  }),
  usuario: z.object({
    nombre: z.string(),
    cc: z.string(),
    idRed: z.string(),
    telefono: z.string(),
  }),
  equipo: z.object({
    nombreEquipo: z.string(),
    responsable: z.string(),
    portatil: equipoRetiroSchema,
    perifericos: z.object({
      asignados: z.array(z.string()).optional(),
      trasladados: z.array(z.string()).optional(),
    }).optional(),
  }).optional(),
  objetivo: z.string().optional(),
  observaciones: z.string().optional(),
  softwareInstalado: z.array(z.string()).optional(),
  retiro: retiroSchema.optional(),
  reubicacion: reubicacionSchema.optional(),
  firmas: z.object({
    fechaEntrega: z.date().optional(),
    fechaFirma: z.date().optional(),
    soporteURL: z.string().optional(),
    colaboradorURL: z.string().optional(),
    soporteOrigenURL: z.string().optional(),
    soporteDestinoURL: z.string().optional(),
    nuevoResponsableURL: z.string().optional(),
  }).optional(),
  datosFuncionario: z.object({
    entrega: z.object({
      nombre: z.string().optional(),
      cargo: z.string().optional(),
      firmaURL: z.string().optional(),
    }).optional(),
    recibe: z.object({
      nombre: z.string().optional(),
      cargo: z.string().optional(),
      firmaURL: z.string().optional(),
    }).optional(),
  }).optional(),
  estado: z.string().optional(),
  depreciacion: z.object({
    fechaCompra: z.string().optional(),
    aniosUso: z.number().optional(),
  }).optional(),
  valorEquipo: z.number().optional(),
});
export type ActaEquipoData = z.infer<typeof ActaEquipoSchema>;
