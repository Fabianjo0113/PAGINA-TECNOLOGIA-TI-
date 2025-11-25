
import {
    LayoutDashboard,
    Package,
    Calendar,
    Archive,
    Send,
    BookOpen,
    Users,
    Settings,
    FileText,
    Home,
    FilePlus,
    List,
    PackageOpen,
    Wrench,
    Search,
    Plane,
    ClipboardCheck,
    Briefcase,
    Wand2,
    Video,
    Presentation,
    PackageCheck,
    Bot,
    FileDiff,
    MessageSquare,
    ListPlus,
    Phone,
    ArrowRight,
    ArrowLeft,
    FileStack,
    FileBarChart,
    LandPlot,
    Store,
    KeyRound,
    Truck,
    ShoppingCart,
    Building,
    DollarSign,
    ClipboardList,
    Recycle,
    Shield,
    ArrowLeftRight,
    PackagePlus,
    PackageMinus,
    BookCopy,
    Network,
} from 'lucide-react';

export const navConfig = [
    {
        href: '/',
        label: 'Inicio',
        icon: Home,
    },
    { 
        href: '/admin/reportes/general', 
        label: 'Dashboard y Reportes', 
        icon: LayoutDashboard,
        roles: ['admin'],
    },
    {
        label: 'Gestión de Operaciones',
        icon: Wrench,
        roles: ['admin', 'lider_proceso', 'financiero', 'tienda_admin', 'COORDINADOR DE SOPORTE', 'AUXILIAR DE SERVICIO TI'],
        subItems: [
             {
                label: 'Actas y Remisiones',
                icon: FileText,
                roles: ['admin', 'lider_proceso', 'financiero', 'tienda_admin', 'COORDINADOR DE SOPORTE', 'AUXILIAR DE SERVICIO TI'],
                subItems: [
                    { href: '/consultar-acta', label: 'Búsqueda General de Actas', icon: Search },
                    { href: '/actas/historial', label: 'Mantenimiento', icon: Wrench },
                    { href: '/actas/entrega-retiro/historial', label: 'Entrega/Retiro', icon: Truck },
                    { href: '/gestion-actas/informe-tecnico/historial', label: 'Informe Técnico', icon: FileText },
                    { href: '/remisiones', label: 'Remisiones', icon: Send },
                ]
            },
            {
                label: 'Viáticos',
                icon: Plane,
                roles: ['admin', 'lider_proceso', 'financiero', 'COORDINADOR DE SOPORTE', 'AUXILIAR DE SERVICIO TI'],
                subItems: [
                    { href: '/financiera', label: 'Nuevo Viático', icon: FilePlus },
                    { href: '/financiera/viaticos/gestion', label: 'Gestión de Viáticos', icon: Wrench, roles: ['admin', 'lider_proceso', 'financiero'] },
                    { href: '/financiera/viaticos/historial', label: 'Historial de Viáticos', icon: List },
                    { href: '/financiera/tabla-viaticos', label: 'Tabla de Viáticos', icon: ClipboardCheck },
                ]
            },
            {
                label: 'Préstamo de Equipos',
                icon: Package,
                roles: ['admin', 'COORDINADOR DE SOPORTE', 'AUXILIAR DE SERVICIO TI'],
                subItems: [
                    { href: '/lending/new', label: 'Nueva Solicitud', icon: FilePlus },
                    { href: '/lending/historial', label: 'Historial', icon: List },
                    { href: '/lending/calendar', label: 'Calendario', icon: Calendar },
                ]
            },
            {
                label: 'Inventario TI',
                href: '/inventory',
                icon: Briefcase,
                roles: ['admin', 'COORDINADOR DE SOPORTE', 'AUXILIAR DE SERVICIO TI'],
            },
        ]
    },
    {
        label: 'Inventario y Ventas',
        icon: Archive,
        roles: ['admin', 'tienda_admin', 'COORDINADOR DE SOPORTE', 'AUXILIAR DE SERVICIO TI', 'telecom_admin', 'insumos_admin'],
        subItems: [
            {
                label: 'Portal de Ventas (e-lab)',
                icon: Store,
                roles: ['admin', 'tienda_admin', 'COORDINADOR DE SOPORTE', 'AUXILIAR DE SERVICIO TI'],
                subItems: [
                    { href: '/elab', label: 'Catálogo de Productos', icon: BookCopy },
                    { href: '/cart', label: 'Mis Pedidos', icon: ShoppingCart },
                ]
            },
            {
                label: 'Telecomunicaciones',
                href: '/inventario/telecom',
                icon: Network, // Nuevo ícono para telecomunicaciones
                roles: ['admin', 'telecom_admin'],
            },
            {
                label: 'Gestión de Inventario',
                icon: PackageOpen,
                roles: ['admin', 'tienda_admin', 'telecom_admin', 'insumos_admin'],
                 subItems: [
                    { href: '/inventario-admin/stock', label: 'Stock Final', icon: FileStack },
                    { href: '/inventario-admin/entradas', label: 'Registrar Compra (Entrada)', icon: PackagePlus },
                    { href: '/inventario-admin/salidas', label: 'Salida de Repuestos', icon: PackageMinus },
                    { href: '/inventario-admin/devoluciones', label: 'Devolución a Proveedor', icon: ArrowLeft },
                    { href: '/inventario-admin/recuperados', label: 'Repuestos Recuperados', icon: Recycle },
                    { href: '/inventario-admin/transferencias', label: 'Transferencia entre Bodegas', icon: ArrowLeftRight },
                ]
            },
             {
                label: 'Administración de Tienda',
                icon: Wrench,
                roles: ['admin', 'tienda_admin'],
                 subItems: [
                    { href: '/admin/elab/products', label: 'Gestión de Productos', icon: Wrench },
                    { href: '/admin/elab/orders', label: 'Gestión de Pedidos', icon: List },
                    { href: '/admin/proveedores', label: 'Proveedores', icon: Building },
                    { 
                        label: 'Informes',
                        icon: FileBarChart,
                        subItems: [
                            { href: '/admin/elab/reports', label: 'Informe de Ventas', icon: FileBarChart },
                            { href: '/inventario-admin/informes', label: 'Informe de Inventario', icon: FileBarChart },
                        ]
                    },
                ]
            },
        ]
    },
     {
        label: 'Base de Conocimiento',
        icon: BookOpen,
        roles: ['admin', 'lider_proceso', 'financiero', 'tienda_admin', 'COORDINADOR DE SOPORTE', 'AUXILIAR DE SERVICIO TI'],
        subItems: [
            { href: '/presentacion', label: 'Centro de Presentaciones', icon: Presentation },
            { href: '/presentacion/curso-induccion', label: 'Curso de Inducción', icon: BookOpen },
            { href: '/knowledge-base', label: 'Soporte con IA', icon: Bot },
        ]
    },
    {
        label: 'Administración del Portal',
        icon: Settings,
        roles: ['admin'],
        subItems: [
            {
                label: 'Encuestas',
                icon: ClipboardCheck,
                subItems: [
                    { href: '/surveys', label: 'Gestión de Encuestas', icon: ClipboardList },
                    { href: '/admin/reportes/encuestas-satisfaccion', label: 'Resultados', icon: FileBarChart },
                    { href: '/satisfaccion/administracion', label: 'Preguntas', icon: Settings },
                ]
            },
            {
                label: 'Gestión de Personal',
                icon: Users,
                subItems: [
                    { href: '/admin/users', label: 'Usuarios del Portal', icon: Users },
                    { href: '/admin/planta-personal', label: 'Planta de Personal', icon: Briefcase },
                    { href: '/admin/lider-proceso', label: 'Líderes de Proceso', icon: Users },
                    { href: '/admin/sedes', label: 'Gestión de Sedes', icon: LandPlot },
                    { href: '/admin/viaticos', label: 'Gestión de Viáticos', icon: DollarSign },
                    { href: '/admin/roles', label: 'Roles y Permisos', icon: Shield },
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
