import { create } from 'zustand'
import type { EntregaRetiroActaData, TipoActa } from '@/lib/schema'

interface State {
  paso: 1 | 2 | 3
  estado: 'BORRADOR' | 'EN_FIRMA' | 'FIRMADA' | 'CERRADA'
  actaId?: string
  data: Partial<EntregaRetiroActaData>
  setPaso: (p: 1 | 2 | 3) => void
  setTipo: (t: TipoActa) => void
  patch: (p: Partial<EntregaRetiroActaData>) => void
  setEstado: (e: State['estado']) => void
  setActaId: (id: string) => void
  resetStep: () => void;
}

export const useActa = create<State>((set) => ({
  paso: 1,
  estado: 'BORRADOR',
  data: {
    tipoActa: 'ENTREGA',
    fecha: new Date().toISOString().slice(0, 10),
    ubicacion: { regional: '', sede: '', piso: '', puesto: '', area: '' },
    usuario: { nombre: '', cc: '', idRed: '', telefono: '' },
    equipo: {
      portatil: { placa: '', marca: '', sn: '', modelo: '', procesador: '', ram: '', disco: '', so: '' },
      perifericos: { asignados: [], trasladados: [] }
    },
    retiro: { condicion: 'Operativo', backup: true, formateoBajoNivel: false, devolucion: {} },
    softwareInstalado: [],
  },
  setPaso: (p) => set({ paso: p }),
  resetStep: () => set({ paso: 1 }),
  setTipo: (t) => set(s => ({ data: { ...s.data, tipoActa: t } })),
  patch: (p) => set(s => ({
    data: {
        ...s.data,
        ...p,
        // Deep merge for nested objects if they exist in the patch
        ubicacion: p.ubicacion ? { ...s.data.ubicacion, ...p.ubicacion } : s.data.ubicacion,
        usuario: p.usuario ? { ...s.data.usuario, ...p.usuario } : s.data.usuario,
        equipo: p.equipo ? {
            ...s.data.equipo,
            ...p.equipo,
            portatil: p.equipo.portatil ? { ...s.data.equipo?.portatil, ...p.equipo.portatil } : s.data.equipo?.portatil,
            perifericos: p.equipo.perifericos ? { ...s.data.equipo?.perifericos, ...p.equipo.perifericos } : s.data.equipo?.perifericos,
        } : s.data.equipo,
        retiro: p.retiro ? { ...s.data.retiro, ...p.retiro } : s.data.retiro,
    }
  })),
  setEstado: (e) => set({ estado: e }),
  setActaId: (id) => set({ actaId: id })
}))
