import {
    Home, FileText, FilePlus, List, PackageOpen, Wrench, Package, Truck, KeyRound, User as UserIcon, Users, Settings, Bell, ShoppingCart, Store, ClipboardCheck, Plane, LayoutDashboard, Briefcase, Wand2, Video, Presentation, Calendar, PackageCheck, Bot, BookOpen, BarChart, FileDiff, MessageSquare, ListPlus, Phone, ArrowRight, ArrowLeft, FileStack, FileBarChart, Archive, LandPlot, Search as SearchIcon
} from 'lucide-react';

export const navConfig = [
    {
        href: '/',
        label: 'Inicio',
        icon: Home,
    },
    {
        href: '/crear-acta',
        label: 'Nueva Acta',
        icon: FilePlus,
    },
    {
        href: '/actas/historial',
        label: 'Historial Actas',
        icon: List,
    },
     {
        href: '/consultar-acta',
        label: 'Consultar',
        icon: SearchIcon,
    },
    {
        href: '/entrega-retiro-equipos',
        label: 'Acta Entrega/Retiro',
        icon: PackageOpen,
    },
    {
        href: '/inventario',
        label: 'Inventario',
        icon: Archive,
    },
    {
        href: '/financiera/viaticos',
        label: 'Viáticos',
        icon: Plane,
    },
    {
        href: '/remisiones',
        label: 'Remisiones',
        icon: Truck,
    },
    {
        href: '/solicitud-prestamo',
        label: 'Préstamos',
        icon: Package,
    },
    {
        href: '/elab',
        label: 'Tienda e-lab',
        icon: Store,
    },
    {
        href: '/tutoriales',
        label: 'Tutoriales',
        icon: BookOpen,
    },
     {
        href: '/admin/users',
        label: 'Admin',
        icon: Settings,
    }
];
