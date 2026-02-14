
import { create } from 'zustand'
import type { ActaEquipoData, TipoActa } from '@/lib/schema'

interface State {
  paso: 1|2|3
  estado: 'BORRADOR'|'EN_FIRMA'|'FIRMADA'|'CERRADA'
  actaId?: string
  data: Partial<ActaEquipoData>
  setPaso: (p:1|2|3)=>void
  setTipo: (t:TipoActa)=>void
  patch: (p: Partial<ActaEquipoData>)=>void
  setEstado: (e:State['estado'])=>void
  setActaId: (id:string)=>void
  setFechaEntrega: (d: Date | null) => void
  setFechaFirma: (d: Date | null) => void
}

export const useActa = create<State>((set)=>({
  paso:1, estado:'BORRADOR',
  data: {
    tipo: 'ENTREGA',
    fecha: new Date().toISOString().slice(0,10),
    noCaso: '',
    ubicacion: { sede:'', piso:'', puesto:'', area:'' },
    usuario: { nombre:'', cc:'', idRed:'', telefono:'' },
    equipo: {
      nombreEquipo:'',
      responsable:'',
      portatil: { placa:'', marca:'', sn:'', modelo:'', procesador:'', ram:'', disco:'', so:'' },
      perifericos: {
        asignados: [],
        trasladados: []
      }
    },
    firmas: {
        fechaEntrega: new Date(),
        fechaFirma: undefined,
    }
  },
  setPaso:(p)=>set({ paso:p }),
  setTipo:(t)=>set(s=>({ data:{ ...s.data, tipo:t } })),
  patch:(p)=>set(s=>({ data: { ...s.data, ...p } })),
  setEstado:(e)=>set({ estado:e }),
  setActaId:(id)=>set({ actaId:id }),
  setFechaEntrega:(d)=>set(s=>({ data: { ...s.data, firmas: { ...s.data.firmas, fechaEntrega: d ?? undefined } }})),
  setFechaFirma:(d)=>set(s=>({ data: { ...s.data, firmas: { ...s.data.firmas, fechaFirma: d ?? undefined } }})),
}))
