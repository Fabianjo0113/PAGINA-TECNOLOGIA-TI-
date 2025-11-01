import {
    Home, FileText, FilePlus, List, PackageOpen, Wrench, Package, Truck, KeyRound, User as UserIcon, Users, Settings, Bell, ShoppingCart, Store, ClipboardCheck, Plane, LayoutDashboard, Briefcase, Wand2, Video, Presentation, Calendar, PackageCheck, Bot, BookOpen, BarChart, FileDiff, MessageSquare, ListPlus, Phone, ArrowRight, ArrowLeft, FileStack, FileBarChart, Archive, LandPlot, Search, History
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
            { href: '/actas/historial', label: 'Historial Actas', icon: List },
            { href: '/crear-acta', label: 'Nueva Acta', icon: FilePlus },
            { href: '/actas-entrega-retiro/historial', label: 'Historial Entregas', icon: List },
            { href: '/entrega-retiro-equipos', label: 'Acta Entrega/Retiro', icon: PackageOpen },
            { href: '/gestion-actas/informe-tecnico/historial', label: 'Historial Informes', icon: List },
            { href: '/gestion-actas/informe-tecnico', label: 'Nuevo Informe Técnico', icon: FileDiff },
        ]
    },
    {
        label: 'Bodega y Tienda',
        icon: ShoppingCart,
        subItems: [
            { href: '/inventario', label: 'Inventario General', icon: List },
            { href: '/inventario-admin/entradas', label: 'Registrar Compra', icon: ArrowRight },
            { href: '/inventario-admin/salidas', label: 'Salida de Repuestos', icon: ArrowLeft },
            { href: '/elab', label: 'Tienda e-lab', icon: Store },
            { href: '/cart', label: 'Carrito', icon: ShoppingCart },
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
            { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { href: '/admin/users', label: 'Usuarios', icon: Users },
            { href: '/admin/planta-personal', label: 'Planta de Personal', icon: Briefcase },
            { href: '/admin/lider-proceso', label: 'Líder de Proceso', icon: UserIcon },
            { href: '/admin/elab/products', label: 'Gestión de Productos', icon: Wrench },
            { href: '/admin/elab/orders', label: 'Gestión de Pedidos', icon: List },
            { href: '/admin/elab/reports', label: 'Reportes de Ventas', icon: BarChart },
        ]
    }
];
