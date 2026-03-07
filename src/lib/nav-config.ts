
import {
    Home, FileText, FilePlus, List, PackageOpen, Wrench, Package, Truck, KeyRound, User as UserIcon, Users, Settings, Bell, ShoppingCart, Store, ClipboardCheck, Plane, LayoutDashboard, Briefcase, Wand2, Video, Presentation, Calendar, PackageCheck, Bot, BookOpen, BarChart, FileDiff, MessageSquare, ListPlus, Phone, ArrowRight, ArrowLeft, FileStack, FileBarChart, Archive, LandPlot, Search, Shield, Map, ArrowLeftRight, Recycle, Check, Network, PackagePlus, PackageMinus, Handshake, DollarSign, Workflow, Zap, Boxes, History, Building
} from 'lucide-react';

export const navConfig = [
    {
        href: '/dashboard',
        label: 'Dashboard Principal',
        icon: LayoutDashboard,
        permissions: 'view:dashboard',
    },
    {
        label: 'Operaciones',
        icon: Zap,
        permissions: 'view:operaciones',
        subItems: [
            { href: '/operaciones/programador-ia', label: 'Programador IA', icon: Bot, permissions: 'view:operaciones:programador' },
            { href: '/operaciones/route-manager', label: 'Gestor de Rutas', icon: Map, permissions: 'view:operaciones:rutas' },
            { href: '/operaciones/planeador', label: 'Planeador y Tareas', icon: ClipboardCheck, permissions: 'view:tasks' },
            { href: '/operaciones/activity-log', label: 'Registro de Actividades', icon: List, permissions: 'view:operaciones:log' },
        ],
    },
    {
        label: 'Gestión y Soporte',
        icon: Wrench,
        permissions: 'view:gestion',
        subItems: [
             {
                label: 'Mesa de Ayuda',
                icon: MessageSquare,
                permissions: 'view:helpdesk',
                subItems: [
                    { href: '/soporte/centro-ayuda', label: 'Centro de Ayuda', icon: MessageSquare, permissions: 'create:task' },
                    { href: '/soporte/asistente', label: 'Asistente de Soporte', icon: Bot, permissions: 'use:support_assistant' },
                ]
            },
            {
                label: 'Actas y Reportes',
                icon: FileText,
                permissions: 'view:actas',
                subItems: [
                    { href: '/crear-acta', label: 'Nueva Acta de Mantenimiento', icon: FilePlus, permissions: 'create:acta' },
                    { href: '/soporte/actas-tic', label: 'Actas TIC (FOR-TIC-07)', icon: FileText, permissions: 'create:acta_entrega_retiro' },
                    { href: '/gestion-actas/informe-tecnico', label: 'Nuevo Informe Técnico', icon: FileDiff, permissions: 'create:informe_tecnico' },
                    { href: '/actas/historial', label: 'Historial de Actas', icon: List, permissions: 'view:actas:historial' },
                    { href: '/actas/entrega-retiro/historial', label: 'Historial Entregas/Retiros', icon: List, permissions: 'view:actas_entrega_retiro:historial' },
                    { href: '/gestion-actas/informe-tecnico/historial', label: 'Historial Informes', icon: List, permissions: 'view:informes_tecnicos:historial' },
                    { href: '/actas/consultar', label: 'Consultar Actas', icon: Search, permissions: 'view:actas:consultar' },
                ]
            },
            {
                label: 'Remisiones y Movimientos',
                icon: Truck,
                permissions: 'view:remisiones',
                subItems: [
                    { href: '/remisiones', label: 'Crear Remisión', icon: FilePlus, permissions: 'create:remision' },
                    { href: '/remisiones/historial', label: 'Historial de Remisiones', icon: List, permissions: 'view:remisiones:historial' },
                    { href: '/remisiones/gestion', label: 'Gestión Avanzada', icon: Wrench, permissions: 'manage:remisiones' },
                ]
            },
            {
                label: 'Préstamo de Equipos',
                icon: Handshake,
                permissions: 'view:prestamos',
                subItems: [
                    { href: '/solicitud-prestamo', label: 'Solicitar Préstamo', icon: FilePlus, permissions: 'create:prestamo_solicitud' },
                    { href: '/prestamos/calendario', label: 'Calendario de Disponibilidad', icon: Calendar, permissions: 'view:prestamos:calendario' },
                    { href: '/prestamos/historial', label: 'Historial de Préstamos', icon: List, permissions: 'view:prestamos:historial' },
                    { href: '/prestamos/entregas', label: 'Gestionar Entregas', icon: PackageCheck, permissions: 'manage:prestamos_entrega' },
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
                    { href: '/inventario-admin/telecomunicaciones', label: 'Inventario Telco', icon: Network, permissions: 'view:inventory:telecom' },
                ]
            },
            {
                label: 'e-lab Tienda',
                icon: ShoppingCart,
                permissions: 'view:tienda_elab',
                subItems: [
                    { href: '/elab', label: 'Catálogo de la Tienda', icon: Store, permissions: 'view:elab' },
                    { href: '/cart', label: 'Mi Carrito', icon: ShoppingCart, permissions: 'view:elab' },
                    { href: '/admin/elab/orders', label: 'Historial de Pedidos', icon: List, permissions: 'view:orders' },
                    { href: '/admin/elab/products', label: 'Administrar Productos', icon: Wrench, permissions: 'manage:products' },
                    { href: '/admin/elab/reports', label: 'Reportes de Ventas', icon: BarChart, permissions: 'manage:reports' },
                ]
            },
             {
                label: 'Gestión de Inventario',
                icon: Package,
                permissions: 'view:gestion_stock',
                subItems: [
                    { href: '/inventario-admin/proveedores', label: 'Gestión de Proveedores', icon: Building, permissions: 'manage:suppliers' },
                    { href: '/inventario-admin/entradas', label: 'Registrar Compras', icon: ShoppingCart, permissions: 'manage:stock_in' },
                    { href: '/inventario-admin/salidas', label: 'Registrar Salidas', icon: PackageMinus, permissions: 'manage:stock_out' },
                    { href: '/inventario-admin/transferencias', label: 'Transferencias', icon: ArrowLeftRight, permissions: 'manage:stock_transfer' },
                    { href: '/inventario-admin/devoluciones', label: 'Devoluciones', icon: ArrowRight, permissions: 'manage:stock_return' },
                    { href: '/inventario-admin/recuperados', label: 'Recuperados de Lab', icon: Recycle, permissions: 'manage:stock_salvage' },
                    { href: '/inventario-admin/informes', label: 'Informes de Movimientos', icon: FileBarChart, permissions: 'view:inventory_reports' },
                ]
            },
            {
                label: 'Bodega Administrativa',
                icon: Boxes,
                permissions: 'view:bodega',
                subItems: [
                    { href: '/bodega/solicitud', label: 'Hacer Solicitud', icon: FilePlus, permissions: 'view:bodega' },
                    { href: '/bodega', label: 'Stock Actual', icon: Archive, permissions: 'view:bodega' },
                    { href: '/bodega/historial', label: 'Historial Movimientos', icon: History, permissions: 'view:bodega' },
                    { href: '/bodega/gestion', label: 'Gestionar Solicitudes', icon: Wrench, permissions: 'manage:bodega' },
                    { href: '/bodega/mis-solicitudes', label: 'Mis Solicitudes', icon: List, permissions: 'view:bodega' },
                    { href: '/bodega/informes', label: 'Informes', icon: BarChart, permissions: 'manage:bodega' },
                ]
            },
        ]
    },
    {
        label: 'Financiero',
        icon: DollarSign,
        permissions: 'view:financiero',
        subItems: [
            {
                label: 'Viáticos',
                icon: Plane,
                permissions: 'view:viaticos',
                subItems: [
                    { href: '/financiera/viaticos', label: 'Nuevo Viático', icon: FilePlus, permissions: 'create:viatico' },
                    { href: '/financiera/dashboard', label: 'Dashboard de Viáticos', icon: LayoutDashboard, permissions: 'manage:viaticos' },
                    { href: '/financiera/viaticos/gestion', label: 'Aprobaciones', icon: Check, permissions: 'manage:viaticos' },
                    { href: '/financiera/viaticos/historial', label: 'Historial de Solicitudes', icon: List, permissions: 'view:viaticos:historial' },
                    { href: '/financiera/tabla-viaticos', label: 'Tabla de Viáticos', icon: ClipboardCheck, permissions: 'manage:viaticos_table' },
                ]
            },
            {
                label: 'Reembolsos',
                icon: DollarSign,
                permissions: 'view:reembolsos',
                 subItems: [
                    { href: '/financiera/reembolso-gastos', label: 'Nuevo Reembolso', icon: FilePlus, permissions: 'create:reembolso' },
                    { href: '/financiera/reembolsos/historial', label: 'Historial de Reembolsos', icon: List, permissions: 'view:reembolsos' },
                    { href: '/financiera/reembolsos/gestion', label: 'Gestionar Aprobaciones', icon: Wrench, permissions: 'manage:reembolsos' },
                 ]
            }
        ]
    },
     {
        label: 'Academia Digital',
        icon: BookOpen,
        permissions: 'view:capacitacion',
        subItems: [
            { href: '/curso-induccion', label: 'Curso de Inducción', icon: BookOpen, permissions: 'view:course' },
            { href: '/tutoriales', label: 'Tutoriales y Guías', icon: Video, permissions: 'view:tutorials' },
            { href: '/knowledge-base', label: 'Asistente IA', icon: Bot, permissions: 'view:knowledge_base' },
            { href: '/documentacion', label: 'Documentación Técnica', icon: FileText, permissions: 'view:documentation' },
            { href: '/presentacion', label: 'Presentaciones', icon: Presentation, permissions: 'view:presentations' },
            { href: '/presentacion/vision-y-roadmap', label: 'Visión y Roadmap', icon: Zap, permissions: 'view:dashboard' },
        ]
    },
    {
        label: 'Panel Administrativo',
        icon: Settings,
        permissions: 'view:admin',
        subItems: [
            { 
                label: 'Dashboards y Reportes',
                icon: LayoutDashboard,
                permissions: 'view:dashboard',
                subItems: [
                    { href: '/dashboard', label: 'Dashboard Principal', icon: LayoutDashboard, permissions: 'view:dashboard' },
                    { href: '/dashboard/operaciones', label: 'Reporte de Operaciones', icon: Wrench, permissions: 'view:dashboard' },
                    { href: '/dashboard/financiero', label: 'Reporte Financiero', icon: DollarSign, permissions: 'view:dashboard' },
                    { href: '/dashboard/inventario', label: 'Reporte de Inventario', icon: Package, permissions: 'view:dashboard' },
                    { href: '/dashboard/operaciones/reporte-semanal', label: 'Reporte Semanal Eficiencia', icon: BarChart, permissions: 'view:dashboard' },
                ]
            },
            {
                label: 'Talento y Roles',
                icon: Users,
                permissions: 'view:personal_module',
                subItems: [
                    { href: '/admin/users', label: 'Usuarios del Portal', icon: Users, permissions: 'manage:users' },
                    { href: '/admin/planta-personal', label: 'Planta de Personal', icon: Briefcase, permissions: 'manage:personnel' },
                    { href: '/admin/permisos', label: 'Permisos y Roles', icon: Shield, permissions: 'manage:permissions' },
                ]
            },
             {
                label: 'Control y Cumplimiento',
                icon: ClipboardCheck,
                permissions: 'view:encuestas_module',
                subItems: [
                    { href: '/satisfaccion', label: 'Realizar Encuesta', icon: FilePlus, permissions: 'view:surveys' },
                    { href: '/admin/reportes/encuestas-satisfaccion', label: 'Resultados de Encuestas', icon: BarChart, permissions: 'view:surveys:results' },
                    { href: '/satisfaccion/administracion', label: 'Administrar Encuestas', icon: Settings, permissions: 'manage:surveys' },
                ]
            },
            {
                label: 'Herramientas Corporativas',
                icon: Wand2,
                permissions: 'view:utilidades_module',
                subItems: [
                    { href: '/utilidades/telepresencia', label: 'Agendar Telepresencia', icon: Video, permissions: 'view:telepresencia' },
                    { href: '/directorio-interno', label: 'Directorio Telefónico', icon: Phone, permissions: 'view:directorio_interno' },
                    { href: '/utilidades/generador-nomenclatura', label: 'Generador Nomenclatura', icon: Wand2, permissions: 'use:generador_nomenclatura' },
                    { href: '/utilidades/nomenclatura', label: 'Estándar de Nomenclatura', icon: BookOpen, permissions: 'view:nomenclatura' },
                    { href: '/utilidades/generador-flujograma', label: 'Generador de Flujograma', icon: Workflow, permissions: 'use:flowchart_generator' },
                    { href: '/utilidades/calendario', label: 'Calendario de Festivos', icon: Calendar, permissions: 'view:calendar' },
                    { href: '/admin/sedes', label: 'Administrar Sedes', icon: Map, permissions: 'manage:sedes' },
                ]
            },
        ]
    }
];
