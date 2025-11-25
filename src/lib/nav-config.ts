
import {
    Home, FileText, FilePlus, List, PackageOpen, Wrench, Package, Truck, KeyRound, User as UserIcon, Users, Settings, Bell, ShoppingCart, Store, ClipboardCheck, Plane, LayoutDashboard, Briefcase, Wand2, Video, Presentation, Calendar, PackageCheck, Bot, BookOpen, BarChart, FileDiff, MessageSquare, ListPlus, Phone, ArrowRight, ArrowLeft, FileStack, FileBarChart, Archive, LandPlot, Search, Recycle, ArrowLeftRight, History, Boxes, Network
} from 'lucide-react';

export const navConfig = [
    {
        href: '/',
        label: 'Inicio',
        icon: Home,
    },
    {
        label: 'Gestión de Operaciones',
        icon: Wrench,
        subItems: [
            {
                label: 'Actas y Mantenimiento',
                icon: FileText,
                subItems: [
                    { href: '/crear-acta', label: 'Nueva Acta de Mant.', icon: FilePlus },
                    { href: '/entrega-retiro-equipos', label: 'Acta Entrega/Retiro', icon: PackageOpen },
                    { href: '/gestion-actas/informe-tecnico', label: 'Crear Informe Técnico', icon: FilePlus },
                    { href: '/actas/historial', label: 'Historial de Actas', icon: List },
                    { href: '/consultar-acta', label: 'Búsqueda Avanzada', icon: Search },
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
            {
                label: 'Remisiones',
                icon: Truck,
                subItems: [
                    { href: '/remisiones', label: 'Crear Remisión', icon: FilePlus },
                    { href: '/remisiones/historial', label: 'Historial de Remisiones', icon: List },
                    { href: '/remisiones/gestion', label: 'Gestión de Remisiones', icon: Wrench },
                ]
            },
            {
                label: 'Viáticos',
                icon: Plane,
                subItems: [
                    { href: '/financiera', label: 'Solicitud de Viáticos', icon: FilePlus },
                    { href: '/financiera/viaticos/gestion', label: 'Gestión de Viáticos', icon: Wrench },
                    { href: '/financiera/viaticos/historial', label: 'Historial de Viáticos', icon: List },
                    { href: '/financiera/tabla-viaticos', label: 'Maestro de Tarifas', icon: ClipboardCheck },
                ]
            },
        ]
    },
    {
        label: 'Activos y Adquisiciones',
        icon: Archive,
        subItems: [
             {
                href: '/inventario',
                label: 'Inventario General TI',
                icon: Briefcase,
            },
            {
                label: 'e-lab y Repuestos',
                icon: ShoppingCart,
                subItems: [
                    { href: '/elab', label: 'Catálogo de Productos (e-lab)', icon: Store },
                    { href: '/admin/elab/orders', label: 'Historial de Pedidos', icon: History },
                    {
                        label: 'Movimientos de Stock',
                        icon: Boxes,
                        allowedRoles: ['admin', 'gestor_inventario'],
                        subItems: [
                            { href: '/inventario-admin/entradas', label: 'Entrada por Compra', icon: ShoppingCart },
                            { href: '/inventario-admin/salidas', label: 'Salida de Repuestos', icon: ArrowLeft },
                            { href: '/inventario-admin/devoluciones', label: 'Devolución a Proveedor', icon: ArrowRight },
                            { href: '/inventario-admin/recuperados', label: 'Repuestos Recuperados', icon: Recycle },
                            { href: '/inventario-admin/transferencias', label: 'Transferencia entre Bodegas', icon: ArrowLeftRight },
                        ]
                    },
                    {
                        label: 'Administración de Tienda',
                        icon: Settings,
                        allowedRoles: ['admin', 'gestor_inventario'],
                        subItems: [
                             { href: '/inventario-admin/productos', label: 'Gestión de Productos', icon: Wrench },
                             { href: '/inventario-admin/proveedores', label: 'Proveedores', icon: LandPlot },
                             { href: '/admin/elab/reports', label: 'Informe de Ventas e-lab', icon: BarChart },
                             { href: '/inventario-admin/informes', label: 'Informes de Inventario', icon: FileBarChart },
                             { href: '/inventario-admin/telecomunicaciones', label: 'Inventario Telecomunicaciones', icon: Network },
                        ]
                    }
                ]
            }
        ]
    },
     {
        label: 'Base de Conocimiento',
        icon: BookOpen,
        subItems: [
            { href: '/knowledge-base', label: 'Asistente IA', icon: Bot },
            { href: '/tutoriales', label: 'Tutoriales y Guías', icon: Video },
            { href: '/presentacion', label: 'Presentaciones', icon: Presentation },
            { href: '/curso-induccion', label: 'Curso de Inducción', icon: BookOpen },
        ]
    },
    {
        label: 'Administración del Portal',
        icon: Settings,
        subItems: [
            { href: '/dashboard', label: 'Dashboard General', icon: LayoutDashboard },
            {
                label: 'Gestión de Personal',
                icon: Users,
                subItems: [
                    { href: '/admin/users', label: 'Usuarios del Portal', icon: Users },
                    { href: '/admin/planta-personal', label: 'Planta de Personal', icon: Briefcase },
                    { href: '/admin/lider-proceso', label: 'Líderes de Proceso', icon: UserIcon },
                ]
            },
             {
                label: 'Reportes y Analíticas',
                icon: BarChart,
                subItems: [
                    { href: '/admin/elab/reports', label: 'Informe de Ventas e-lab', icon: BarChart },
                    { href: '/admin/reportes/encuestas-satisfaccion', label: 'Resultados Encuestas', icon: ClipboardCheck },
                     { href: '/inventario-admin/informes', label: 'Informes de Inventario', icon: FileBarChart },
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

    