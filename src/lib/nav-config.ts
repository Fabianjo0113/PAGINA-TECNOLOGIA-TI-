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
    Network, // Importar el nuevo icono
} from 'lucide-react';

export const navConfig = [
    {
        href: '/dashboard',
        label: 'Inicio',
        icon: Home,
    },
    { 
        href: '/dashboard/admin/reportes/general', 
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
                    { href: '/dashboard/actas/consultar', label: 'Búsqueda General de Actas', icon: Search },
                    { href: '/dashboard/actas/historial', label: 'Mantenimiento', icon: Wrench },
                    { href: '/dashboard/actas/entrega-retiro/historial', label: 'Entrega/Retiro', icon: Truck },
                    { href: '/dashboard/gestion-actas/informe-tecnico/historial', label: 'Informe Técnico', icon: FileText },
                    { href: '/dashboard/remisiones', label: 'Remisiones', icon: Send },
                ]
            },
            {
                label: 'Viáticos',
                icon: Plane,
                roles: ['admin', 'lider_proceso', 'financiero', 'COORDINADOR DE SOPORTE', 'AUXILIAR DE SERVICIO TI'],
                subItems: [
                    { href: '/dashboard/financiera', label: 'Nuevo Viático', icon: FilePlus },
                    { href: '/dashboard/financiera/viaticos/gestion', label: 'Gestión de Viáticos', icon: Wrench, roles: ['admin', 'lider_proceso', 'financiero'] },
                    { href: '/dashboard/financiera/viaticos/historial', label: 'Historial de Viáticos', icon: List },
                    { href: '/dashboard/financiera/tabla-viaticos', label: 'Tabla de Viáticos', icon: ClipboardCheck },
                ]
            },
            {
                label: 'Préstamo de Equipos',
                icon: Package,
                roles: ['admin', 'COORDINADOR DE SOPORTE', 'AUXILIAR DE SERVICIO TI'],
                subItems: [
                    { href: '/dashboard/lending/new', label: 'Nueva Solicitud', icon: FilePlus },
                    { href: '/dashboard/lending/historial', label: 'Historial', icon: List },
                    { href: '/dashboard/lending/calendar', label: 'Calendario', icon: Calendar },
                ]
            },
            {
                label: 'Inventario TI',
                href: '/dashboard/inventory',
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
                    { href: '/dashboard/elab', label: 'Catálogo de Productos', icon: BookCopy },
                    { href: '/dashboard/elab/cart', label: 'Mis Pedidos', icon: ShoppingCart },
                ]
            },
            {
                label: 'Telecomunicaciones',
                href: '/dashboard/inventario/telecom',
                icon: Network, // Nuevo ícono para telecomunicaciones
                roles: ['admin', 'telecom_admin'],
            },
            {
                label: 'Gestión de Inventario',
                icon: PackageOpen,
                roles: ['admin', 'tienda_admin', 'telecom_admin', 'insumos_admin'],
                 subItems: [
                    { href: '/dashboard/inventario-admin/stock', label: 'Stock Final', icon: FileStack },
                    { href: '/dashboard/inventario-admin/entradas', label: 'Registrar Compra (Entrada)', icon: PackagePlus },
                    { href: '/dashboard/inventario-admin/salidas', label: 'Salida de Repuestos', icon: PackageMinus },
                    { href: '/dashboard/inventario-admin/devoluciones', label: 'Devolución a Proveedor', icon: ArrowLeft },
                    { href: '/dashboard/inventario-admin/recuperados', label: 'Repuestos Recuperados', icon: Recycle },
                    { href: '/dashboard/inventario-admin/transferencias', label: 'Transferencia entre Bodegas', icon: ArrowLeftRight },
                ]
            },
             {
                label: 'Administración de Tienda',
                icon: Wrench,
                roles: ['admin', 'tienda_admin'],
                 subItems: [
                    { href: '/dashboard/admin/elab/products', label: 'Gestión de Productos', icon: Wrench },
                    { href: '/dashboard/admin/elab/orders', label: 'Gestión de Pedidos', icon: List },
                    { href: '/dashboard/admin/proveedores', label: 'Proveedores', icon: Building },
                    { 
                        label: 'Informes',
                        icon: FileBarChart,
                        subItems: [
                            { href: '/dashboard/admin/elab/reports', label: 'Informe de Ventas', icon: FileBarChart },
                            { href: '/dashboard/inventario-admin/informes', label: 'Informe de Inventario', icon: FileBarChart },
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
            { href: '/dashboard/presentacion', label: 'Centro de Presentaciones', icon: Presentation },
            { href: '/dashboard/presentacion/curso-induccion', label: 'Curso de Inducción', icon: BookOpen },
            { href: '/dashboard/knowledge-base', label: 'Soporte con IA', icon: Bot },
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
                    { href: '/dashboard/surveys', label: 'Gestión de Encuestas', icon: ClipboardList },
                    { href: '/dashboard/admin/reportes/encuestas-satisfaccion', label: 'Resultados', icon: FileBarChart },
                    { href: '/dashboard/satisfaccion/administracion', label: 'Preguntas', icon: Settings },
                ]
            },
            {
                label: 'Gestión de Personal',
                icon: Users,
                subItems: [
                    { href: '/dashboard/admin/users', label: 'Usuarios del Portal', icon: Users },
                    { href: '/dashboard/admin/planta-personal', label: 'Planta de Personal', icon: Briefcase },
                    { href: '/dashboard/admin/lider-proceso', label: 'Líderes de Proceso', icon: Users },
                    { href: '/dashboard/admin/sedes', label: 'Gestión de Sedes', icon: LandPlot },
                    { href: '/dashboard/admin/viaticos', label: 'Gestión de Viáticos', icon: DollarSign },
                    { href: '/dashboard/admin/roles', label: 'Roles y Permisos', icon: Shield },
                ]
            },
            {
                label: 'Utilidades',
                icon: Wand2,
                subItems: [
                    { href: '/dashboard/utilidades/telepresencia', label: 'Agenda Telepresencia', icon: Video },
                    { href: '/dashboard/directorio-interno', label: 'Directorio Interno', icon: Phone },
                    { href: '/dashboard/utilidades/generador-nomenclatura', label: 'Generador Nomenclatura', icon: Wand2 },
                    { href: '/dashboard/utilidades/nomenclatura', label: 'Ver Nomenclatura', icon: BookOpen },
                ]
            },
        ]
    }
];
