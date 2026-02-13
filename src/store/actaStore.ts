import { create } from 'zustand'
import type { EntregaRetiroActaData, TipoActa } from '@/lib/schema'

interface State {
  paso: number
  estado: 'BORRADOR'|'EN_FIRMA'|'FIRMADA'|'CERRADA'
  actaId?: string
  data: Partial<EntregaRetiroActaData>
  setPaso: (p: number)=>void
  setTipo: (t:TipoActa)=>void
  patch: (p: Partial<EntregaRetiroActaData>)=>void
  setEstado: (e:State['estado'])=>void
  setActaId: (id:string)=>void
  resetStep: () => void;
}

export const useActa = create<State>((set)=>({
  paso:0, 
  estado:'BORRADOR',
  data: {
    tipo: 'ENTREGA',
    fecha: new Date().toISOString().slice(0,10),
    ubicacion: { regional:'', sede:'', piso:'', puesto:'' },
    usuario: { nombre:'', cc:'', idRed:'' },
    equipo: { portatil:{ placa:'', marca:'', sn:'', modelo:'' } }
  },
  setPaso:(p)=>set({ paso:p }),
  resetStep: () => set({ paso: 0 }),
  setTipo:(t)=>set(s=>({ data:{ ...s.data, tipo:t } })),
  patch:(p)=>set(s=>({ data: { ...s.data, ...p } })),
  setEstado:(e)=>set({ estado:e }),
  setActaId:(id)=>set({ actaId:id })
}))
