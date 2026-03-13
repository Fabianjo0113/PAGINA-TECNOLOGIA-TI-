import type { RoleData } from "./schema";

export type Extension = {
  id: number;
  name: string;
  department: string;
  extension: string;
  celular: string;
  location?: string;
  address?: string;
  regional: Regional;
  imageUrl?: string;
};

export type Regional =
  | 'ATLANTICO'
  | 'MAGDALENA'
  | 'Bolívar Norte'
  | 'Bolívar Centro'
  | 'Bolívar Sur'
  | 'Córdoba Bajo Sinú'
  | 'Córdoba Alto Sinú'
  | 'CENTRAL'
  | 'SUCRE'
  | 'REGIONAL SUCRE'
  | 'REGIONAL CORDOBA'
  | 'BOLIVAR SUR'
  | 'BOLIVAR CENTRO'
  | 'REGIONAL MAGDALENA'
  | 'REGIONAL ATLANTICO'
  | 'BOLIVAR NORTE';

export const defaultRoles: RoleData[] = [
    { id: 'admin', name: "Administrador", description: "Acceso total a todas las funcionalidades del sistema.", permissions: ["*"] },
    { id: 'tecnico', name: "Técnico", description: "Acceso a módulos de gestión de actas, inventario y solicitudes.", permissions: ["view:inventory", "view:actas:historial", "view:actas:consultar", "create:acta", "create:acta_entrega_retiro", "view:actas_entrega_retiro:historial", "create:informe_tecnico", "view:informes_tecnicos:historial", "view:elab", "create:order", "view:tutorials", "view:presentations", "view:knowledge_base", "view:telepresencia", "view:directorio_interno", "use:generador_nomenclatura", "view:nomenclatura", "view:profile", "create:prestamo_solicitud"] },
    { id: 'gestor_inventario', name: "Gestor de Inventario", description: "Acceso a la gestión de inventario y la tienda e-lab.", permissions: ["view:remisiones", "create:remision", "manage:remisiones", "view:elab", "manage:products", "view:orders", "manage:reports", "manage:stock_in", "manage:stock_out", "view:stock", "view:inventory_reports"] },
    { id: 'financiero', name: "Financiero", description: "Acceso a la gestión y aprobación de viáticos.", permissions: ["create:viatico", "manage:viaticos", "view:viaticos:historial", "manage:viaticos_table"] },
    { id: 'lider_proceso', name: "Líder de Proceso", description: "Puede aprobar solicitudes de su equipo.", permissions: ["view:portal-regional", "manage:viaticos", "approve:prestamos", "create:prestamo_solicitud", "view:prestamos:historial", "create:viatico", "view:viaticos:historial", "view:operaciones:programador"] },
    { id: 'usuario', name: "Usuario Estándar", description: "Acceso limitado a solicitudes y consultas personales.", permissions: ["view:dashboard", "view:profile", "create:prestamo_solicitud"] }
];
