
import {
    Home, FileText, FilePlus, List, PackageOpen, Wrench, Package, Truck, KeyRound, User as UserIcon, Users, Settings, Bell, ShoppingCart, Store, ClipboardCheck, Plane, LayoutDashboard, Briefcase, Wand2, Video, Presentation, Calendar, PackageCheck, Bot, BookOpen, BarChart, FileDiff, MessageSquare, ListPlus, Phone, ArrowRight, ArrowLeft, FileStack, FileBarChart, Archive, LandPlot, Search, Shield
} from 'lucide-react';

export const navConfig = [
    {
        href: '/',
        label: 'Inicio',
        icon: Home,
        roles: ['admin', 'tecnico', 'gestor_inventario', 'financiero', 'lider_proceso', 'usuario'],
    },
    {
        label: 'Gestión y Soporte',
        icon: Wrench,
        roles: ['admin', 'tecnico', 'gestor_inventario', 'financiero', 'lider_proceso', 'usuario'],
        subItems: [
            {
                label: 'Actas',
                icon: FileText,
                roles: ['admin', 'tecnico'],
                subItems: [
                    { href: '/actas/historial', label: 'Historial Mant.', icon: List, roles: ['admin', 'tecnico'] },
                    { href: '/actas/consultar', label: 'Consultar Equipo/Acta', icon: Search, roles: ['admin', 'tecnico'] },
                    { href: '/crear-acta', label: 'Nueva Acta en Blanco', icon: FilePlus, roles: ['admin', 'tecnico'] },
                    { href: '/entrega-retiro-equipos', label: 'Acta Entrega/Retiro', icon: PackageOpen, roles: ['admin', 'tecnico'] },
                    { href: '/actas/entrega-retiro/historial', label: 'Historial Entregas', icon: List, roles: ['admin', 'tecnico'] },
                    { href: '/gestion-actas/informe-tecnico', label: 'Crear Informe Técnico', icon: FilePlus, roles: ['admin', 'tecnico'] },
                    { href: '/gestion-actas/informe-tecnico/historial', label: 'Historial Informes', icon: List, roles: ['admin', 'tecnico'] },
                ]
            },
            {
                label: 'Remisiones',
                icon: Truck,
                roles: ['admin', 'gestor_inventario'],
                subItems: [
                    { href: '/remisiones', label: 'Crear Remisión', icon: FilePlus, roles: ['admin', 'gestor_inventario'] },
                    { href: '/remisiones/historial', label: 'Consultar Historial', icon: List, roles: ['admin', 'gestor_inventario'] },
                    { href: '/remisiones/gestion', label: 'Gestión de Remisiones', icon: Wrench, roles: ['admin', 'gestor_inventario'] },
                ]
            },
            {
                label: 'Viáticos',
                icon: Plane,
                roles: ['admin', 'financiero', 'lider_proceso'],
                subItems: [
                    { href: '/financiera', label: 'Nuevo Viático', icon: FilePlus, roles: ['admin', 'financiero', 'lider_proceso'] },
                    { href: '/financiera/viaticos/gestion', label: 'Gestión de Viáticos', icon: Wrench, roles: ['admin', 'financiero', 'lider_proceso'] },
                    { href: '/financiera/viaticos/historial', label: 'Historial de Viáticos', icon: List, roles: ['admin', 'financiero', 'lider_proceso'] },
                    { href: '/financiera/tabla-viaticos', label: 'Tabla de Viáticos', icon: ClipboardCheck, roles: ['admin', 'financiero'] },
                ]
            },
            {
                label: 'Préstamo de Equipos',
                icon: Package,
                roles: ['admin', 'tecnico', 'lider_proceso', 'usuario'],
                subItems: [
                    { href: '/solicitud-prestamo', label: 'Nueva Solicitud', icon: FilePlus, roles: ['admin', 'tecnico', 'lider_proceso', 'usuario'] },
                    { href: '/prestamos/calendario', label: 'Calendario de Préstamos', icon: Calendar, roles: ['admin', 'tecnico'] },
                    { href: '/prestamos/historial', label: 'Historial de Préstamos', icon: List, roles: ['admin', 'tecnico', 'lider_proceso', 'usuario'] },
                    { href: '/prestamos/entregas', label: 'Gestión de Entregas', icon: PackageCheck, roles: ['admin', 'tecnico'] },
                ]
            },
        ]
    },
    {
        label: 'Activos y Adquisiciones',
        icon: Archive,
        roles: ['admin', 'tienda_admin', 'tecnico', 'gestor_inventario'],
        subItems: [
            {
                label: 'Inventario TI',
                icon: Briefcase,
                roles: ['admin', 'tecnico'],
                subItems: [
                    { href: '/inventario', label: 'Inventario General', icon: List, roles: ['admin', 'tecnico'] },
                    { href: '/inventario', label: 'Programación Mant.', icon: Calendar, roles: ['admin', 'tecnico'] },
                ]
            },
            {
                label: 'e-lab Tienda',
                icon: ShoppingCart,
                roles: ['admin', 'tienda_admin', 'tecnico', 'gestor_inventario'],
                subItems: [
                    { href: '/elab', label: 'Tienda Virtual', icon: Store, roles: ['admin', 'tienda_admin', 'tecnico', 'gestor_inventario'] },
                    { href: '/admin/elab/products', label: 'Gestión de Productos', icon: Wrench, roles: ['admin', 'tienda_admin'] },
                    { href: '/admin/elab/orders', label: 'Historial de Pedidos', icon: List, roles: ['admin', 'tienda_admin'] },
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
        roles: ['admin', 'tecnico', 'lider_proceso', 'usuario', 'view:tutorials', 'view:presentations', 'view:knowledge_base'],
        subItems: [
            { href: '/curso-induccion', label: 'Curso de Inducción', icon: BookOpen, roles: ['admin', 'tecnico'] },
            { href: '/tutoriales', label: 'Tutoriales', icon: Video, roles: ['admin', 'tecnico', 'view:tutorials', 'lider_proceso', 'usuario'] },
            { href: '/knowledge-base', label: 'Soporte con IA', icon: Bot, roles: ['admin', 'tecnico', 'view:knowledge_base'] },
            { href: '/documentacion', label: 'Documentación Técnica', icon: FileText, roles: ['admin', 'tecnico'] },
            { href: '/presentacion', label: 'Presentaciones', icon: Presentation, roles: ['admin', 'tecnico', 'lider_proceso', 'view:presentations'] },
        ]
    },
    {
        label: 'Administración',
        icon: Settings,
        roles: ['admin', 'tecnico', 'lider_proceso', 'financiero', 'usuario'],
        subItems: [
            { href: '/dashboard', label: 'Dashboard y Reportes', icon: LayoutDashboard, roles: ['admin'] },
            {
                label: 'Encuestas',
                icon: ClipboardCheck,
                roles: ['admin'],
                subItems: [
                    { href: '/satisfaccion', label: 'Encuesta', icon: FilePlus, roles: ['admin'] },
                    { href: '/admin/reportes/encuestas-satisfaccion', label: 'Resultados', icon: BarChart, roles: ['admin'] },
                    { href: '/satisfaccion/administracion', label: 'Admin. Encuestas', icon: Settings, roles: ['admin'] },
                ]
            },
            {
                label: 'Gestión de Personal',
                icon: Users,
                roles: ['admin'],
                subItems: [
                    { href: '/admin/users', label: 'Usuarios del Portal', icon: Users, roles: ['admin'] },
                    { href: '/admin/planta-personal', label: 'Planta de Personal', icon: Briefcase, roles: ['admin'] },
                    { href: '/admin/lider-proceso', label: 'Líder de Proceso', icon: UserIcon, roles: ['admin'] },
                    { href: '/admin/permisos', label: 'Permisos y Roles', icon: Shield, roles: ['admin'] },
                ]
            },
            {
                label: 'Utilidades',
                icon: Wand2,
                roles: ['admin', 'tecnico', 'lider_proceso', 'financiero', 'usuario'],
                subItems: [
                    { href: '/utilidades/telepresencia', label: 'Agenda Telepresencia', icon: Video, roles: ['admin', 'tecnico'] },
                    { href: '/directorio-interno', label: 'Directorio Interno', icon: Phone, roles: ['admin', 'tecnico', 'lider_proceso', 'financiero', 'usuario'] },
                    { href: '/utilidades/generador-nomenclatura', label: 'Generador Nomenclatura', icon: Wand2, roles: ['admin', 'tecnico'] },
                    { href: '/utilidades/nomenclatura', label: 'Ver Nomenclatura', icon: BookOpen, roles: ['admin', 'tecnico'] },
                ]
            },
        ]
    }
];
