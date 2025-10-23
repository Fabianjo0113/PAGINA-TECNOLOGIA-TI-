
import {
    Home, FileText, FilePlus, List, PackageOpen, Wrench, Package, Truck, KeyRound, User as UserIcon, Users, Settings, Bell, ShoppingCart, Store, ClipboardCheck, Plane, LayoutDashboard, Briefcase, Wand2, Video, Presentation, Calendar, PackageCheck, Bot, BookOpen, BarChart, FileDiff, MessageSquare, ListPlus, Phone, ArrowRight, ArrowLeft, FileStack, FileBarChart, Archive, LandPlot, Search, Building
} from 'lucide-react';

export const navConfig = [
    {
        href: '/',
        label: 'Inicio',
        icon: Home,
    },
    {
        label: 'Gestión y Soporte',
        icon: Wrench,
        subItems: [
            {
                label: 'Actas',
                icon: FileText,
                subItems: [
                    { href: '/actas/historial', label: 'Historial Mant.', icon: List },
                    { href: '/consultar-acta', label: 'Consultar Equipo/Acta', icon: Search },
                    { href: '/crear-acta', label: 'Nueva Acta en Blanco', icon: FilePlus },
                    { href: '/entrega-retiro-equipos', label: 'Acta Entrega/Retiro', icon: PackageOpen },
                    { href: '/actas-entrega-retiro/historial', label: 'Historial Entregas', icon: List },
                    { href: '/gestion-actas/informe-tecnico', label: 'Crear Informe Técnico', icon: FilePlus },
                    { href: '/gestion-actas/informe-tecnico/historial', label: 'Historial Informes', icon: List },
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
                label: 'Préstamo de Equipos',
                icon: Package,
                subItems: [
                    { href: '/solicitud-prestamo', label: 'Nueva Solicitud', icon: FilePlus },
                    { href: '/prestamos/calendario', label: 'Calendario de Préstamos', icon: Calendar },
                    { href: '/prestamos/historial', label: 'Historial de Préstamos', icon: List },
                    { href: '/prestamos/entregas', label: 'Gestión de Entregas', icon: PackageCheck },
                ]
            },
        ]
    },
    {
        label: 'Activos y Adquisiciones',
        icon: Archive,
        subItems: [
            {
                label: 'Inventario TI',
                icon: Briefcase,
                subItems: [
                    { href: '/inventario', label: 'Inventario General', icon: List },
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
                label: 'Bodega Repuestos',
                icon: Building,
                subItems: [
                     { href: '/inventario-admin/stock', label: 'Stock y Gestión', icon: FileStack },
                     { href: '/inventario-admin/entradas', label: 'Registrar Compra', icon: ShoppingCart },
                     { href: '/inventario-admin/salidas', label: 'Salida de Repuestos', icon: ArrowLeft },
                     { href: '/inventario-admin/informes', label: 'Informes', icon: FileBarChart },
                     { href: '/inventario-admin/proveedores', label: 'Proveedores', icon: Building },
                ]
            }
        ]
    },
     {
        label: 'Capacitación y Conocimiento',
        icon: BookOpen,
        subItems: [
            { href: '/curso-induccion', label: 'Curso de Inducción', icon: BookOpen },
            { href: '/tutoriales', label: 'Tutoriales', icon: Video },
            { href: '/knowledge-base', label: 'Soporte con IA', icon: Bot },
            { href: '/documentacion', label: 'Documentación Técnica', icon: FileText },
            { href: '/presentacion', label: 'Presentaciones', icon: Presentation },
        ]
    },
    {
        label: 'Administración',
        icon: Settings,
        subItems: [
            { href: '/dashboard', label: 'Dashboard y Reportes', icon: LayoutDashboard },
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
                    { href: '/admin/lider-proceso', label: 'Líder de Proceso', icon: UserIcon },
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
