

import { Home, Package, Truck, Wrench, FileText, User, Users, Settings, Briefcase, BarChart, DollarSign, ShoppingCart, KeyRound, LandPlot, Building, ClipboardCheck, Recycle, Shield, ArrowLeftRight, PackagePlus, PackageMinus, Handshake, Plane, List, UserPlus, FileUp, FileDown, Bot, Workflow, BrainCircuit, BookOpen, Calendar, Map, FileSignature, FileHeart, FileClock, ShoppingBag, FolderGit2, MapPinned, Inbox, Headset, Archive, Store, Boxes, Receipt, Component } from 'lucide-react';

export const navConfig = [
    { label: 'Dashboard Principal', href: '/dashboard', icon: 'LayoutDashboard', permissions: 'view:dashboard' },
    {
        label: 'Portal Regional',
        icon: 'MapPinned',
        href: '/portal-regional',
        permissions: 'view:portal-regional',
    },
    {
        label: 'Operaciones',
        icon: 'Wrench',
        permissions: 'group:operaciones',
        subItems: [
            { label: 'Cronograma de Mantenimiento', href: '/operaciones/cronograma-mantenimiento', icon: 'Calendar', permissions: 'view:inventory:schedule' },
            { label: 'Programador IA', href: '/operaciones/programador-ia', permissions: 'view:operaciones:programador' },
            { label: 'Registro de Actividades', href: '/operaciones/activity-log', permissions: 'view:operaciones:activity-log' },
        ],
    },
    {
        label: 'Gestión y Soporte',
        icon: 'Briefcase',
        permissions: 'group:soporte',
        subItems: [
            { 
                label: 'Mesa de Ayuda', 
                icon: 'Headset',
                permissions: 'group:soporte:helpdesk',
                subItems: [
                    { label: 'Centro de Ayuda', href: '/soporte/centro-ayuda', permissions: 'view:soporte:centro-ayuda' },
                    { label: 'Planeador y Tareas', href: '/operaciones/planeador', permissions: 'view:operaciones:planeador' },
                    { label: 'Asistente de Soporte', href: '/soporte/asistente', permissions: 'view:soporte:asistente' },
                ]
            },
            {
                label: 'Actas y Reportes',
                icon: 'FileText',
                permissions: 'group:actas',
                subItems: [
                    { label: 'Nueva Acta de Mantenimiento', href: '/crear-acta', permissions: 'create:acta' },
                    { label: 'Actas TIC (FOR-TIC-07)', href: '/soporte/actas-tic', permissions: 'create:acta_entrega_retiro' },
                    { label: 'Nuevo Informe Técnico', href: '/gestion-actas/informe-tecnico', permissions: 'create:informe_tecnico' },
                    { label: 'Historial de Actas', href: '/actas/historial', permissions: 'view:actas:historial' },
                    { label: 'Historial Entregas/Retiros', href: '/actas/entrega-retiro/historial', permissions: 'view:actas_entrega_retiro:historial'},
                    { label: 'Historial Informes', href: '/gestion-actas/informe-tecnico/historial', permissions: 'view:informes_tecnicos:historial' },
                    { label: 'Consultar Actas', href: '/actas/consultar', permissions: 'view:actas:consultar' },
                ],
            },
             {
                label: 'Remisiones y Movimientos',
                icon: 'Truck',
                permissions: 'group:remisiones',
                subItems: [
                    { label: 'Crear Remisión', href: '/remisiones', permissions: 'create:remision' },
                    { label: 'Historial de Remisiones', href: '/remisiones/historial', permissions: 'view:remisiones:historial' },
                    { label: 'Gestión Avanzada', href: '/remisiones/gestion', permissions: 'manage:remisiones' },
                ],
            },
            {
                label: 'Préstamo de Equipos',
                icon: 'Handshake',
                permissions: 'group:prestamos',
                subItems: [
                    { label: 'Solicitar Préstamo', href: '/solicitud-prestamo', permissions: 'create:prestamo_solicitud' },
                    { label: 'Calendario de Disponibilidad', href: '/prestamos/calendario', permissions: 'view:prestamos:calendario' },
                    { label: 'Historial de Préstamos', href: '/prestamos/historial', permissions: 'view:prestamos:historial' },
                    { label: 'Gestionar Entregas', href: '/prestamos/entregas', permissions: 'manage:prestamos_entrega' },
                ],
            },
        ],
    },
    {
        label: 'Financiero',
        icon: 'DollarSign',
        permissions: 'group:financiero',
        subItems: [
            { 
                label: 'Viáticos', 
                icon: 'Plane',
                permissions: 'group:viaticos',
                subItems: [
                    { label: 'Nuevo Viático', href: '/financiera/viaticos', permissions: 'create:viatico' },
                    { label: 'Dashboard de Viáticos', href: '/financiera/dashboard', permissions: 'manage:viaticos' },
                    { label: 'Aprobaciones', href: '/financiera/viaticos/gestion', permissions: 'manage:viaticos' },
                    { label: 'Historial de Solicitudes', href: '/financiera/viaticos/historial', permissions: 'view:viaticos:historial' },
                    { label: 'Tabla de Viáticos', href: '/financiera/tabla-viaticos', permissions: 'manage:viaticos_table' },
                ]
            },
            {
                label: 'Reembolsos',
                icon: 'Receipt',
                permissions: 'group:reembolsos',
                subItems: [
                    { label: 'Nuevo Reembolso', href: '/financiera/reembolso-gastos', permissions: 'create:reembolso' },
                    { label: 'Gestionar Aprobaciones', href: '/financiera/reembolsos/gestion', permissions: 'manage:reembolsos' },
                    { label: 'Historial de Reembolsos', href: '/financiera/reembolsos/historial', permissions: 'view:reembolsos:historial' },
                ]
            }
        ]
    },
    {
        label: 'Comercial y Stock',
        icon: 'ShoppingCart',
        permissions: 'group:comercial',
        subItems: [
            { 
                label: 'Inventario TI',
                icon: 'Archive',
                permissions: 'group:inventario',
                subItems: [
                    { label: 'Inventario General', href: '/inventario', permissions: 'view:inventory' },
                    { label: 'Inventario Telco', href: '/inventario/telecom', permissions: 'view:inventory:telecom' },
                ]
            },
            {
                label: 'Bodega Administrativa',
                icon: 'Inbox',
                permissions: 'group:bodega',
                subItems: [
                    { label: 'Gestión de Inventario', href: '/bodega', permissions: 'manage:bodega' },
                    { label: 'Solicitar Artículos', href: '/bodega/solicitud', permissions: 'create:bodega_solicitud' },
                    { label: 'Mis Solicitudes', href: '/bodega/mis-solicitudes', permissions: 'view:bodega_solicitud' },
                    { label: 'Aprobar Solicitudes', href: '/bodega/gestion', permissions: 'approve:bodega_solicitud' },
                    { label: 'Historial de Movimientos', href: '/bodega/historial', permissions: 'view:bodega_historial' },
                    { label: 'Informes', href: '/bodega/informes', permissions: 'view:bodega_informes' },
                ]
            },
            {
                label: 'e-lab Tienda',
                icon: 'Store',
                permissions: 'group:elab',
                subItems: [
                    { label: 'Catálogo de la Tienda', href: '/elab', permissions: 'view:elab' },
                    { label: 'Mi Carrito', href: '/cart', permissions: 'view:elab' },
                    { label: 'Historial de Pedidos', href: '/admin/elab/orders', permissions: 'view:orders' },
                    { label: 'Administrar Productos', href: '/admin/elab/products', permissions: 'manage:products' },
                    { label: 'Reportes de Ventas', href: '/admin/elab/reports', permissions: 'manage:reports' },
                ]
            },
            {
                label: 'Gestión de Inventario',
                icon: 'Boxes',
                permissions: 'group:stock',
                subItems: [
                    { label: 'Registrar Compras', href: '/inventario-admin/entradas', permissions: 'manage:stock_in' },
                    { label: 'Registrar Salidas', href: '/inventario-admin/salidas', permissions: 'manage:stock_out' },
                    { label: 'Transferencias', href: '/inventario-admin/transferencias', permissions: 'manage:stock_transfer' },
                    { label: 'Devoluciones', href: '/inventario-admin/devoluciones', permissions: 'manage:stock_return' },
                    { label: 'Recuperados de Lab', href: '/inventario-admin/recuperados', permissions: 'manage:stock_salvage' },
                    { label: 'Informes de Movimientos', href: '/inventario-admin/informes', permissions: 'view:inventory_reports' },
                ]
            }
        ]
    },
    {
        label: 'Academia Digital',
        icon: 'BookOpen',
        permissions: 'group:academia',
        subItems: [
            { label: 'Curso de Inducción', href: '/curso-induccion', permissions: 'view:course' },
            { label: 'Tutoriales y Guías', href: '/tutoriales', permissions: 'view:tutorials' },
            { label: 'Asistente IA', href: '/knowledge-base', permissions: 'view:knowledge_base' },
            { label: 'Documentación Técnica', href: '/documentacion', permissions: 'view:documentation' },
            { 
                label: 'Presentaciones', 
                href: '/presentacion', 
                permissions: 'view:presentations',
                subItems: [
                    { label: 'Visión y Roadmap', href: '/presentacion/vision-y-roadmap', permissions: 'view:presentations' },
                    { label: 'Flujo de Trabajo en Campo', href: '/presentacion/gestion-operaciones', permissions: 'view:presentations' },
                ]
            },
        ]
    },
    {
        label: 'Panel Administrativo',
        icon: 'Settings',
        permissions: 'group:admin',
        subItems: [
            { 
                label: 'Dashboards y Reportes', 
                icon: 'BarChart',
                permissions: 'group:admin:reports',
                subItems: [
                    { label: 'Reporte de Operaciones', href: '/dashboard/operaciones', permissions: 'view:reports:operations' },
                    { label: 'Reporte Financiero', href: '/dashboard/financiero', permissions: 'view:reports:financial' },
                    { label: 'Reporte de Inventario', href: '/dashboard/inventario', permissions: 'view:reports:inventory' },
                    { label: 'Reporte Semanal Eficiencia', href: '/dashboard/operaciones/reporte-semanal', permissions: 'view:reports:efficiency' },
                    { label: 'Reporte de Mantenimiento', href: '/operaciones/reporte-mantenimiento', permissions: 'view:reports:maintenance' },
                ]
            },
            {
                label: 'Talento y Roles',
                icon: 'Users',
                permissions: 'group:admin:users',
                subItems: [
                    { label: 'Usuarios del Portal', href: '/admin/users', permissions: 'manage:users' },
                    { label: 'Planta de Personal', href: '/admin/planta-personal', permissions: 'manage:personnel' },
                    { label: 'Permisos y Roles', href: '/admin/permisos', permissions: 'manage:permissions' },
                ]
            },
            {
                label: 'Control y Cumplimiento',
                icon: 'Shield',
                permissions: 'group:admin:compliance',
                subItems: [
                    { 
                        label: 'Encuestas', 
                        icon: 'FileHeart',
                        permissions: 'group:admin:surveys',
                        subItems: [
                            { label: 'Realizar Encuesta', href: '/satisfaccion', permissions: 'view:surveys' },
                            { label: 'Resultados de Encuestas', href: '/admin/reportes/encuestas-satisfaccion', permissions: 'view:surveys:results' },
                            { label: 'Administrar Encuestas', href: '/satisfaccion/administracion', permissions: 'manage:surveys' },
                        ]
                    }
                ]
            },
            {
                label: 'Herramientas Corporativas',
                icon: 'Briefcase',
                permissions: 'group:admin:tools',
                subItems: [
                    { label: 'Agendar Telepresencia', href: '/utilidades/telepresencia', permissions: 'view:telepresencia' },
                    { label: 'Directorio Telefónico', href: '/directorio-interno', permissions: 'view:directorio_interno' },
                    { label: 'Generador Nomenclatura', href: '/utilidades/generador-nomenclatura', permissions: 'use:generador_nomenclatura' },
                    { label: 'Estándar de Nomenclatura', href: '/utilidades/nomenclatura', permissions: 'view:nomenclatura' },
                    { label: 'Generador de Flujograma', href: '/utilidades/generador-flujograma', permissions: 'use:generador_flujograma' },
                    { label: 'Calendario de Festivos', href: '/utilidades/calendario', permissions: 'view:calendario' },
                    { label: 'Administrar Sedes', href: '/admin/sedes', permissions: 'manage:sedes' },
                ]
            },
        ],
    },
];
