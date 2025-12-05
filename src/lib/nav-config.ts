

import {
    Home, FileText, FilePlus, List, PackageOpen, Wrench, Package, Truck, KeyRound, User as UserIcon, Users, Settings, Bell, ShoppingCart, Store, ClipboardCheck, Plane, LayoutDashboard, Briefcase, Wand2, Video, Presentation, Calendar, PackageCheck, Bot, BookOpen, BarChart, FileDiff, MessageSquare, ListPlus, Phone, ArrowRight, ArrowLeft, FileStack, FileBarChart, Archive, LandPlot, Search, Shield, Map, ArrowLeftRight, Recycle
} from 'lucide-react';

export const navConfig = [
    {
        href: '/',
        label: 'Inicio',
        icon: Home,
        permissions: 'view:dashboard',
    },
    {
        label: 'Gestión y Soporte',
        icon: Wrench,
        permissions: 'view:gestion',
        subItems: [
            {
                label: 'Actas de Mantenimiento',
                icon: FileText,
                permissions: 'view:actas',
                subItems: [
                    { href: '/actas/historial', label: 'Historial', icon: List, permissions: 'view:actas:historial' },
                    { href: '/crear-acta', label: 'Crear Acta', icon: FilePlus, permissions: 'create:acta' },
                    { href: '/actas/consultar', label: 'Búsqueda Avanzada', icon: Search, permissions: 'view:actas:consultar' },
                ]
            },
            {
                label: 'Actas Entrega/Retiro',
                icon: PackageOpen,
                permissions: 'view:actas_entrega_retiro',
                subItems: [
                    { href: '/entrega-retiro-equipos', label: 'Crear Acta', icon: FilePlus, permissions: 'create:acta_entrega_retiro' },
                    { href: '/actas/entrega-retiro/historial', label: 'Historial', icon: List, permissions: 'view:actas_entrega_retiro:historial' },
                ]
            },
            {
                label: 'Informes Técnicos',
                icon: FileDiff,
                permissions: 'view:informes_tecnicos',
                 subItems: [
                    { href: '/gestion-actas/informe-tecnico', label: 'Crear Informe', icon: FilePlus, permissions: 'create:informe_tecnico' },
                    { href: '/gestion-actas/informe-tecnico/historial', label: 'Historial', icon: List, permissions: 'view:informes_tecnicos:historial' },
                ]
            },
            {
                label: 'Remisiones',
                icon: Truck,
                permissions: 'view:remisiones',
                subItems: [
                    { href: '/remisiones', label: 'Crear Remisión', icon: FilePlus, permissions: 'create:remision' },
                    { href: '/remisiones/historial', label: 'Historial', icon: List, permissions: 'view:remisiones:historial' },
                    { href: '/remisiones/gestion', label: 'Gestión', icon: Wrench, permissions: 'manage:remisiones' },
                ]
            },
            {
                label: 'Viáticos',
                icon: Plane,
                permissions: 'view:viaticos',
                subItems: [
                    { href: '/financiera', label: 'Nueva Solicitud', icon: FilePlus, permissions: 'create:viatico' },
                    { href: '/financiera/viaticos/historial', label: 'Historial', icon: List, permissions: 'view:viaticos:historial' },
                    { href: '/financiera/viaticos/gestion', label: 'Gestión de Solicitudes', icon: Wrench, permissions: 'manage:viaticos' },
                    { href: '/financiera/tabla-viaticos', label: 'Tabla de Tarifas', icon: ClipboardCheck, permissions: 'manage:viaticos_table' },
                ]
            },
            {
                label: 'Préstamo de Equipos',
                icon: Package,
                permissions: 'view:prestamos',
                subItems: [
                    { href: '/solicitud-prestamo', label: 'Nueva Solicitud', icon: FilePlus, permissions: 'create:prestamo_solicitud' },
                    { href: '/prestamos/calendario', label: 'Calendario', icon: Calendar, permissions: 'view:prestamos:calendario' },
                    { href: '/prestamos/historial', label: 'Historial', icon: List, permissions: 'view:prestamos:historial' },
                    { href: '/prestamos/entregas', label: 'Gestión de Entregas', icon: PackageCheck, permissions: 'manage:prestamos_entrega' },
                ]
            },
        ]
    },
    {
        label: 'Activos y Adquisiciones',
        icon: Archive,
        permissions: 'view:activos',
        subItems: [
            {
                label: 'Inventario TI',
                icon: Briefcase,
                permissions: 'view:inventario_ti',
                subItems: [
                    { href: '/inventario', label: 'Inventario General', icon: List, permissions: 'view:inventory' },
                    { href: '/inventario', label: 'Programación Mant.', icon: Calendar, permissions: 'view:inventory:schedule' },
                ]
            },
            {
                label: 'Tienda e-lab',
                icon: ShoppingCart,
                permissions: 'view:tienda_elab',
                subItems: [
                    { href: '/elab', label: 'Tienda Virtual', icon: Store, permissions: 'view:elab' },
                    { href: '/admin/elab/products', label: 'Gestión de Productos', icon: Wrench, permissions: 'manage:products' },
                    { href: '/admin/elab/orders', label: 'Historial de Pedidos', icon: List, permissions: 'view:orders' },
                    { href: '/admin/elab/reports', label: 'Informes de Ventas', icon: BarChart, permissions: 'manage:reports' },
                ]
            },
             {
                label: 'Gestión de Stock',
                icon: Package,
                permissions: 'view:gestion_stock',
                subItems: [
                    { href: '/inventario-admin/entradas', label: 'Registrar Compra', icon: ShoppingCart, permissions: 'manage:stock_in' },
                    { href: '/inventario-admin/salidas', label: 'Salida para Mantenimiento', icon: ArrowLeft, permissions: 'manage:stock_out' },
                    { href: '/inventario-admin/transferencias', label: 'Transferencias', icon: ArrowLeftRight, permissions: 'manage:stock_transfer' },
                    { href: '/inventario-admin/devoluciones', label: 'Devolución a Proveedor', icon: ArrowRight, permissions: 'manage:stock_return' },
                    { href: '/inventario-admin/recuperados', label: 'Repuestos Recuperados', icon: Recycle, permissions: 'manage:stock_salvage' },
                    { href: '/inventario-admin/informes', label: 'Informes de Inventario', icon: FileBarChart, permissions: 'view:inventory_reports' },
                ]
            }
        ]
    },
     {
        label: 'Capacitación y Conocimiento',
        icon: BookOpen,
        permissions: 'view:capacitacion',
        subItems: [
            { href: '/curso-induccion', label: 'Curso de Inducción', icon: BookOpen, permissions: 'view:course' },
            { href: '/tutoriales', label: 'Tutoriales', icon: Video, permissions: 'view:tutorials' },
            { href: '/knowledge-base', label: 'Soporte con IA', icon: Bot, permissions: 'view:knowledge_base' },
            { href: '/documentacion', label: 'Documentación Técnica', icon: FileText, permissions: 'view:documentation' },
            { href: '/presentacion', label: 'Presentaciones', icon: Presentation, permissions: 'view:presentations' },
        ]
    },
    {
        label: 'Administración',
        icon: Settings,
        permissions: 'view:admin',
        subItems: [
            { href: '/dashboard', label: 'Dashboard y Reportes', icon: LayoutDashboard, permissions: 'view:dashboard' },
            {
                label: 'Encuestas',
                icon: ClipboardCheck,
                permissions: 'view:encuestas_module',
                subItems: [
                    { href: '/satisfaccion', label: 'Encuesta', icon: FilePlus, permissions: 'view:surveys' },
                    { href: '/admin/reportes/encuestas-satisfaccion', label: 'Resultados', icon: BarChart, permissions: 'view:surveys:results' },
                    { href: '/satisfaccion/administracion', label: 'Admin. Encuestas', icon: Settings, permissions: 'manage:surveys' },
                ]
            },
            {
                label: 'Gestión de Personal',
                icon: Users,
                permissions: 'view:personal_module',
                subItems: [
                    { href: '/admin/users', label: 'Usuarios del Portal', icon: Users, permissions: 'manage:users' },
                    { href: '/admin/planta-personal', label: 'Planta de Personal', icon: Briefcase, permissions: 'manage:personnel' },
                    { href: '/admin/lider-proceso', label: 'Líder de Proceso', icon: UserIcon, permissions: 'manage:process_leader' },
                    { href: '/admin/roles', label: 'Permisos y Roles', icon: Shield, permissions: 'manage:permissions' },
                ]
            },
            {
                label: 'Utilidades',
                icon: Wand2,
                permissions: 'view:utilidades_module',
                subItems: [
                    { href: '/utilidades/telepresencia', label: 'Agenda Telepresencia', icon: Video, permissions: 'view:telepresencia' },
                    { href: '/directorio-interno', label: 'Directorio Interno', icon: Phone, permissions: 'view:directorio_interno' },
                    { href: '/utilidades/generador-nomenclatura', label: 'Generador Nomenclatura', icon: Wand2, permissions: 'use:generador_nomenclatura' },
                    { href: '/utilidades/nomenclatura', label: 'Ver Nomenclatura', icon: BookOpen, permissions: 'view:nomenclatura' },
                    { href: '/admin/sedes', label: 'Gestión de Sedes', icon: Map, permissions: 'manage:sedes' },
                ]
            },
        ]
    }
];
