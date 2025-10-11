
import {
    Home, FileText, FilePlus, List, PackageOpen, Wrench, Package, Truck, KeyRound, User as UserIcon, Users, Settings, Bell, ShoppingCart, Store, ClipboardCheck, Plane, LayoutDashboard, Briefcase, Wand2, Video, Presentation, Calendar, PackageCheck, Bot, BookOpen, BarChart, FileDiff, MessageSquare, ListPlus, Phone, ArrowRight, ArrowLeft, Archive, FileStack, FileBarChart
} from 'lucide-react';

export const navConfig = [
    {
        href: '/',
        label: 'Inicio',
        icon: Home,
    },
    {
        label: 'Gestión de Actas TI',
        icon: FileText,
        subItems: [
            { href: '/mantenimiento', label: 'Crear/Buscar Acta', icon: FilePlus },
            { href: '/actas', label: 'Historial Mantenimientos', icon: List },
            { href: '/entrega-retiro-equipos', label: 'Acta Entrega/Retiro', icon: PackageOpen },
            { href: '/actas-entrega-retiro/historial', label: 'Historial Entregas', icon: List },
            { href: '/gestion-actas/informe-tecnico', label: 'Crear Informe Técnico', icon: FilePlus },
            { href: '/gestion-actas/informe-tecnico/historial', label: 'Historial Informes', icon: List },
            { href: '/mantenimiento/cronograma', label: 'Programación', icon: Calendar },
        ]
    },
    {
        label: 'Inventario TI',
        icon: Archive,
        subItems: [
            { href: '/inventario', label: 'Inventario General', icon: List },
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
        label: 'Remisiones',
        icon: Truck,
        subItems: [
            { href: '/remisiones', label: 'Crear Remisión', icon: FilePlus },
            { href: '/remisiones/historial', label: 'Consultar Historial', icon: List },
            { href: '/remisiones/gestion', label: 'Gestión de Remisiones', icon: Wrench },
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
        ]
    },
    {
        label: 'Control de Inventario Administrativo',
        icon: Archive,
        subItems: [
            { href: '/inventario-admin/productos', label: 'Productos', icon: Package },
            { href: '/inventario-admin/entradas', label: 'Entrada', icon: ArrowRight },
            { href: '/inventario-admin/salidas', label: 'Salida', icon: ArrowLeft },
            { href: '/inventario-admin/stock', label: 'Stock Final', icon: FileStack },
            { href: '/inventario-admin/informes', label: 'Informes', icon: FileBarChart },
        ]
    },
    {
        label: 'Soporte IA',
        icon: Bot,
        subItems: [
            { href: '/knowledge-base', label: 'Base de Conocimiento', icon: BookOpen },
        ]
    },
    {
        label: 'Curso Inducción',
        icon: BookOpen,
        href: '/curso-induccion',
    },
    {
        label: 'Tutoriales',
        icon: Video,
        href: '/tutoriales',
    },
    {
        label: 'Encuestas',
        icon: ClipboardCheck,
        subItems: [
            { href: '/satisfaccion', label: 'Encuesta', icon: FilePlus },
            { href: '/admin/reportes/encuestas-satisfaccion', label: 'Resultados', icon: BarChart },
            { href: '/satisfaccion/administracion', label: 'Admin. Encuestas', icon: Settings },
            { href: '#', label: 'Informes', icon: FileDiff },
            { href: '#', label: 'Retroalimentación', icon: MessageSquare },
        ]
    },
    {
        label: 'Utilidades',
        icon: Wand2,
        subItems: [
            { href: '/utilidades/generador-nomenclatura', label: 'Generador Nomenclatura', icon: Wand2 },
            { href: '/utilidades/nomenclatura', label: 'Ver Nomenclatura', icon: BookOpen },
            { href: '/utilidades/telepresencia', label: 'Agenda Telepresencia', icon: Video },
            { href: '/directorio-interno', label: 'Directorio Interno', icon: Phone },
        ]
    },
    {
        label: 'Presentaciones',
        icon: Presentation,
        href: '/presentacion',
    },
    {
        label: 'Documentación',
        icon: BookOpen,
        href: '/documentacion',
    },
    {
        label: 'Administración',
        icon: Settings,
        subItems: [
            { href: '/admin/users', label: 'Gestionar Usuarios', icon: Users },
            { href: '/admin/planta-personal', label: 'Planta de Personal', icon: Users },
            { href: '/dashboard', label: 'Reportes', icon: LayoutDashboard },
            { href: '/admin/lider-proceso', label: 'Líder de Proceso', icon: Briefcase },
        ]
    }
];
