
import {
    Home, FileText, FilePlus, List, PackageOpen, Wrench, Package, Truck, KeyRound, User as UserIcon, Users, Settings, Bell, ShoppingCart, Store, ClipboardCheck, Plane, LayoutDashboard, Briefcase, Wand2, Video, Presentation, Calendar, PackageCheck, Bot, BookOpen, BarChart, FileDiff, MessageSquare, ListPlus, Phone, ArrowRight, ArrowLeft, FileStack, FileBarChart, Archive, LandPlot, Search, Shield
} from 'lucide-react';

export const navConfig = [
    {
        href: '/',
        label: 'Inicio',
        icon: Home,
        // No roles property means visible to all authenticated users
    },
    {
        label: 'Gestión y Soporte',
        icon: Wrench,
        roles: ['admin', 'tecnico', 'lider_proceso'],
        subItems: [
            {
                label: 'Actas',
                icon: FileText,
                roles: ['admin', 'tecnico'],
                subItems: [
                    { href: '/actas/historial', label: 'Historial Mant.', icon: List },
                    { href: '/actas/consultar', label: 'Consultar Equipo/Acta', icon: Search },
                    { href: '/crear-acta', label: 'Nueva Acta en Blanco', icon: FilePlus },
                    { href: '/entrega-retiro-equipos', label: 'Acta Entrega/Retiro', icon: PackageOpen },
                    { href: '/actas/entrega-retiro/historial', label: 'Historial Entregas', icon: List },
                    { href: '/gestion-actas/informe-tecnico', label: 'Crear Informe Técnico', icon: FilePlus },
                    { href: '/gestion-actas/informe-tecnico/historial', label: 'Historial Informes', icon: List },
                ]
            },
            {
                label: 'Remisiones',
                icon: Truck,
                roles: ['admin', 'tecnico', 'gestor_inventario'],
                subItems: [
                    { href: '/remisiones', label: 'Crear Remisión', icon: FilePlus },
                    { href: '/remisiones/historial', label: 'Consultar Historial', icon: List },
                    { href: '/remisiones/gestion', label: 'Gestión de Remisiones', icon: Wrench },
                ]
            },
            {
                label: 'Viáticos',
                icon: Plane,
                roles: ['admin', 'financiero', 'lider_proceso', 'tecnico'],
                subItems: [
                    { href: '/financiera', label: 'Nuevo Viático', icon: FilePlus },
                    { href: '/financiera/viaticos/gestion', label: 'Gestión de Viáticos', icon: Wrench, roles: ['admin', 'financiero', 'lider_proceso'] },
                    { href: '/financiera/viaticos/historial', label: 'Historial de Viáticos', icon: List },
                    { href: '/financiera/tabla-viaticos', label: 'Tabla de Viáticos', icon: ClipboardCheck, roles: ['admin', 'financiero'] },
                ]
            },
            {
                label: 'Préstamo de Equipos',
                icon: Package,
                roles: ['admin', 'tecnico'],
                subItems: [
                    { href: '/solicitud-prestamo', label: 'Nueva Solicitud', icon: FilePlus },
                    { href: '/prestamos/calendario', label: 'Calendario de Préstamos', icon: Calendar },
                    { href: '/prestamos/historial', label: 'Historial de Préstamos', icon: List },
                    { href: '/prestamos/entregas', label: 'Gestión de Entregas', icon: PackageCheck },
                ]
            },
            {
                label: 'Inventario TI',
                icon: Briefcase,
                subItems: [
                    { href: '/inventario', label: 'Inventario General', icon: List },
                    { href: '/inventario', label: 'Programación Mant.', icon: Calendar },
                ]
            },
        ]
    },
    {
        label: 'Activos y Adquisiciones',
        icon: Archive,
        roles: ['admin', 'tecnico', 'gestor_inventario', 'tienda_admin'],
        subItems: [
            {
                label: 'e-lab Tienda',
                icon: ShoppingCart,
                roles: ['admin', 'tienda_admin', 'tecnico', 'gestor_inventario'],
                subItems: [
                    { href: '/elab', label: 'Tienda Virtual', icon: Store },
                    { href: '/admin/elab/products', label: 'Gestión de Productos', icon: Wrench, roles: ['admin', 'tienda_admin'] },
                    { href: '/admin/elab/orders', label: 'Historial de Pedidos', icon: List },
                    { href: '/admin/elab/reports', label: 'Informes de Ventas', icon: BarChart, roles: ['admin', 'tienda_admin'] },
                    { href: '/inventario-admin/entradas', label: 'Registrar Compra', icon: ShoppingCart, roles: ['admin', 'gestor_inventario'] },
                    { href: '/inventario-admin/salidas', label: 'Salida de Repuestos', icon: ArrowLeft, roles: ['admin', 'gestor_inventario'] },
                    { href: '/inventario-admin/stock', label: 'Stock Final', icon: FileStack, roles: ['admin', 'gestor_inventario'] },
                    { href: '/inventario-admin/informes', label: 'Informes de Inventario', icon: FileBarChart, roles: ['admin', 'gestor_inventario'] },
                ]
            },
        ]
    },
     {
        label: 'Capacitación y Conocimiento',
        icon: BookOpen,
        roles: ['admin', 'tecnico', 'lider_proceso', 'financiero', 'gestor_inventario', 'tienda_admin'],
        subItems: [
            { href: '/curso-induccion', label: 'Curso de Inducción', icon: BookOpen },
            { href: '/tutoriales', label: 'Tutoriales', icon: Video },
            { href: '/knowledge-base', label: 'Soporte con IA', icon: Bot },
            { href: '/presentacion', label: 'Presentaciones', icon: Presentation },
            { href: '/presentacion/migracion-firebase', label: 'Análisis Tecnológico', icon: FileText, roles: ['admin'] },
            { href: '/presentacion/auxiliares', label: 'Guía para Auxiliares', icon: Users, roles: ['admin', 'tecnico'] },
        ]
    },
    {
        label: 'Administración',
        icon: Settings,
        roles: ['admin'],
        subItems: [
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
                    { href: '/admin/lider-proceso', label: 'Líderes de Proceso', icon: UserIcon },
                    { href: '/admin/permisos', label: 'Permisos y Roles', icon: Shield },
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
