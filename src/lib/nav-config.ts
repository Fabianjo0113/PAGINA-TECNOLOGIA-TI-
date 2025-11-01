import {
    Home, FileText, FilePlus, List, PackageOpen, Wrench, Package, Truck, KeyRound, User as UserIcon, Users, Settings, Bell, ShoppingCart, Store, ClipboardCheck, Plane, LayoutDashboard, Briefcase, Wand2, Video, Presentation, Calendar, PackageCheck, Bot, BookOpen, BarChart, FileDiff, MessageSquare, ListPlus, Phone, ArrowRight, ArrowLeft, FileStack, FileBarChart, Archive, LandPlot, Search as SearchIcon, Building, Recycle, ArrowLeftCircle, PlusCircle
} from 'lucide-react';

export const navConfig = [
    {
        href: '/',
        label: 'Inicio',
        icon: Home,
    },
    {
        label: 'Actas y Documentos',
        icon: FileText,
        subItems: [
            { href: '/actas/historial', label: 'Historial Mantenimientos', icon: List },
            { href: '/consultar-acta', label: 'Consultar Equipo/Acta', icon: SearchIcon },
            { href: '/crear-acta', label: 'Nueva Acta de Mant.', icon: FilePlus },
            { href: '/entrega-retiro-equipos', label: 'Acta Entrega/Retiro', icon: PackageOpen },
            { href: '/actas-entrega-retiro/historial', label: 'Historial Entregas', icon: List },
            { href: '/gestion-actas/informe-tecnico', label: 'Crear Informe Técnico', icon: FilePlus },
            { href: '/gestion-actas/informe-tecnico/historial', label: 'Historial Informes', icon: List },
        ]
    },
    {
        label: 'Bodega y Tienda',
        icon: Store,
        subItems: [
             { href: '/admin/elab/products', label: 'Gestión de Productos', icon: Wrench },
             { href: '/inventario-admin/entradas', label: 'Registrar Compra', icon: ShoppingCart },
             { href: '/inventario-admin/salidas', label: 'Repuestos Recuperados', icon: Recycle },
             { href: '/inventario-admin/devoluciones', label: 'Devoluciones', icon: ArrowLeftCircle },
             { href: '/inventario-admin/informes', label: 'Informes', icon: FileBarChart },
             { href: '/inventario-admin/proveedores', label: 'Proveedores', icon: Building },
             { href: '/elab', label: 'Ir a Tienda e-lab', icon: ShoppingCart },
             { href: '/admin/elab/orders', label: 'Historial de Pedidos', icon: List },
        ]
    },
    {
        label: 'Viáticos y Préstamos',
        icon: Plane,
        subItems: [
            { href: '/financiera', label: 'Nuevo Viático', icon: FilePlus },
            { href: '/financiera/viaticos/gestion', label: 'Gestión de Viáticos', icon: Wrench },
            { href: '/financiera/viaticos/historial', label: 'Historial de Viáticos', icon: List },
            { href: '/financiera/tabla-viaticos', label: 'Tabla de Viáticos', icon: ClipboardCheck },
            { href: '/solicitud-prestamo', label: 'Solicitud de Préstamo', icon: FilePlus },
            { href: '/prestamos/calendario', label: 'Calendario de Préstamos', icon: Calendar },
            { href: '/prestamos/historial', label: 'Historial de Préstamos', icon: List },
            { href: '/prestamos/entregas', label: 'Gestión de Entregas', icon: PackageCheck },
        ]
    },
    {
        label: 'Capacitación',
        icon: BookOpen,
        subItems: [
            { href: '/tutoriales', label: 'Tutoriales', icon: Video },
            { href: '/knowledge-base', label: 'Soporte con IA', icon: Bot },
            { href: '/presentacion', label: 'Presentaciones', icon: Presentation },
        ]
    },
    {
        label: 'Administración',
        icon: Settings,
        subItems: [
            { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { href: '/admin/users', label: 'Gestión de Usuarios', icon: Users },
            { href: '/admin/planta-personal', label: 'Planta de Personal', icon: Briefcase },
            { href: '/admin/lider-proceso', label: 'Líder de Proceso', icon: UserIcon },
            { href: '/directorio-interno', label: 'Directorio Interno', icon: Phone },
             { href: '/utilidades/nomenclatura', label: 'Ver Nomenclatura', icon: BookOpen },
        ]
    }
];
