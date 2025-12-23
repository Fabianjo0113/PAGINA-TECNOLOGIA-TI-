
'use server';

import { db } from '@/lib/firebase';
import { ViaticosDataSchema, type ViaticosData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, updateDoc, where, deleteDoc, setDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { viaticosData as staticViaticosData } from '../viaticos-data';


export async function saveViatico(data: ViaticosData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = ViaticosDataSchema.safeParse(data);
  if (!validation.success) {
    console.error("Viaticos validation failed:", validation.error.format());
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const counterRef = doc(db, 'counters', 'viaticosConsecutivo');
  let consecutivoPlaceholder = 'N/A';

  try {
    const newViaticoId = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      let nextValue = 1;
      if (counterSnap.exists()) {
        nextValue = (counterSnap.data().currentValue || 0) + 1;
      }
      const consecutivo = `VIAT-${String(nextValue).padStart(5, '0')}`;
      consecutivoPlaceholder = consecutivo;
      
      const payload = {
        ...validation.data,
        consecutivo: consecutivo,
        fecha: validation.data.fecha ? Timestamp.fromDate(new Date(validation.data.fecha)) : Timestamp.now(),
        fechaCreacion: Timestamp.now(),
        items: validation.data.items.map(item => ({
            ...item,
            fechaSalida: item.fechaSalida ? Timestamp.fromDate(new Date(item.fechaSalida)) : null,
            fechaRetorno: item.fechaRetorno ? Timestamp.fromDate(new Date(item.fechaRetorno)) : null,
        }))
      };
      
      const newViaticoRef = doc(collection(db, 'viaticos'));
      transaction.set(newViaticoRef, payload);
      
      if (counterSnap.exists()) {
        transaction.update(counterRef, { currentValue: nextValue });
      } else {
        transaction.set(counterRef, { currentValue: nextValue });
      }
      
      return newViaticoRef.id;
    });

    revalidatePath('/financiera/viaticos/historial');
    revalidatePath('/viaticos');
    revalidatePath(`/financiera/viaticos/${newViaticoId}`);
    return { id: newViaticoId, consecutivoPlaceholder };

  } catch (error: any) {
    console.error("Error saving viatico:", error);
    return { error: `Failed to save viatico. Details: ${error.message}` };
  }
}

export async function getViaticosBySerial(serial: string): Promise<(ViaticosData & { id: string })[]> {
    if (!serial) return [];
    try {
        const q = query(collection(db, 'viaticos'), where('equipoSerial', '==', serial), orderBy('fecha', 'desc'));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            const toISOorNull = (date: any): string | null => {
                if (!date) return null;
                const d = date instanceof Timestamp ? date.toDate() : new Date(date);
                return isNaN(d.getTime()) ? null : d.toISOString();
            };
            return {
                id: doc.id,
                ...data,
                fecha: toISOorNull(data.fecha),
                fechaCreacion: toISOorNull(data.fechaCreacion),
            } as unknown as ViaticosData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching viaticos by serial:", error);
        return [];
    }
}


export async function getViaticos(
    filter?: { userId?: string; userRoles?: string[], userName?: string }
): Promise<(ViaticosData & { id: string })[]> {
  try {
    const collectionRef = collection(db, 'viaticos');
    let allViaticos: (ViaticosData & { id: string })[] = [];

    const isAdmin = filter?.userRoles?.includes('admin');
    const isFinanciero = filter?.userRoles?.includes('financiero');
    const isLider = filter?.userRoles?.includes('lider_proceso');

    const toISOorNull = (date: any): string | null => {
        if (!date) return null;
        const d = date instanceof Timestamp ? date.toDate() : new Date(date);
        return isNaN(d.getTime()) ? null : d.toISOString();
    };
    
    const processDoc = (doc: any): ViaticosData & { id: string } => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            fecha: toISOorNull(data.fecha),
            fechaCreacion: toISOorNull(data.fechaCreacion),
            approvedAt: toISOorNull(data.approvedAt),
            items: (data.items || []).map((item: any) => ({
                ...item,
                fechaSalida: toISOorNull(item.fechaSalida),
                fechaRetorno: toISOorNull(item.fechaRetorno),
            })),
        } as unknown as ViaticosData & { id: string };
    };

    if (isAdmin || isFinanciero) {
      // Admin and Financiero see all
      const q = query(collectionRef, orderBy('fechaCreacion', 'desc'));
      const querySnapshot = await getDocs(q);
      allViaticos = querySnapshot.docs.map(processDoc);
    } else if (isLider && filter?.userName) {
      // Lider sees their own and those where they are the superior
      const ownRequestsQuery = query(collectionRef, where('nombreTrabajador', '==', filter.userName));
      const supervisedRequestsQuery = query(collectionRef, where('nombreSuperior', '==', filter.userName));
      
      const [ownSnapshot, supervisedSnapshot] = await Promise.all([
        getDocs(ownRequestsQuery),
        getDocs(supervisedRequestsQuery)
      ]);
      
      const combinedDocs = new Map<string, ViaticosData & { id: string }>();
      ownSnapshot.docs.forEach(doc => combinedDocs.set(doc.id, processDoc(doc)));
      supervisedSnapshot.docs.forEach(doc => combinedDocs.set(doc.id, processDoc(doc)));
      
      allViaticos = Array.from(combinedDocs.values());
    } else if (filter?.userName) {
      // Regular user sees only their own requests
      const q = query(collectionRef, where('nombreTrabajador', '==', filter.userName), orderBy('fechaCreacion', 'desc'));
      const querySnapshot = await getDocs(q);
      allViaticos = querySnapshot.docs.map(processDoc);
    }
    
    // Sort all results by creation date as a final step
    return allViaticos.sort((a, b) => {
        const dateA = a.fechaCreacion ? new Date(a.fechaCreacion).getTime() : 0;
        const dateB = b.fechaCreacion ? new Date(b.fechaCreacion).getTime() : 0;
        return dateB - dateA;
    });

  } catch (error) {
    console.error("Error fetching processed viaticos:", error);
    return [];
  }
}

export async function getPendingViaticos(): Promise<(ViaticosData & { id: string })[]> {
  try {
    const q = query(
      collection(db, 'viaticos'), 
      where('status', 'in', ['Pendiente', 'Aprobado por Lider', 'Aprobado (Pendiente)'])
    );
    const querySnapshot = await getDocs(q);
    const viaticos = querySnapshot.docs.map(doc => {
      const data = doc.data();
      const toISOorNull = (date: any): string | null => {
          if (!date) return null;
          const d = date instanceof Timestamp ? date.toDate() : new Date(date);
          return isNaN(d.getTime()) ? null : d.toISOString();
      };
      return {
        id: doc.id,
        ...data,
        fecha: toISOorNull(data.fecha),
        fechaCreacion: toISOorNull(data.fechaCreacion),
        approvedAt: toISOorNull(data.approvedAt),
        items: (data.items || []).map((item: any) => ({
          ...item,
          fechaSalida: toISOorNull(item.fechaSalida),
          fechaRetorno: toISOorNull(item.fechaRetorno),
        })),
      } as unknown as ViaticosData & { id: string };
    });
    // Sort manually after fetching
    return viaticos.sort((a, b) => (new Date(b.fechaCreacion as string).getTime() || 0) - (new Date(a.fechaCreacion as string).getTime() || 0));
  } catch (error) {
    console.error("Error fetching pending viaticos:", error);
    return [];
  }
}


export async function getViatico(id: string): Promise<(ViaticosData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'viaticos', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      const toISOorNull = (date: any): string | null => {
          if (!date) return null;
          const d = date instanceof Timestamp ? date.toDate() : new Date(date);
          return isNaN(d.getTime()) ? null : d.toISOString();
      };
      return {
        id: docSnap.id,
        ...data,
        fecha: toISOorNull(data.fecha),
        fechaCreacion: toISOorNull(data.fechaCreacion),
        items: (data.items || []).map((item: any) => ({
          ...item,
          fechaSalida: toISOorNull(item.fechaSalida),
          fechaRetorno: toISOorNull(item.fechaRetorno),
        })),
      } as unknown as ViaticosData & { id: string };
    }
    return null;
  } catch (error) {
    console.error("Error fetching viatico:", error);
    return null;
  }
}

export async function updateViaticoStatus(
  id: string,
  status: ViaticosData['status'],
  autorizaNombre: string,
  autorizaFirma: string,
  rejectionReason?: string
): Promise<{ success: boolean; error?: string }> {
  const docRef = doc(db, 'viaticos', id);
  try {
    const payload: any = { status };
    if (status === 'Aprobado por Lider' || status === 'Aprobado por Gerencia') {
      payload.status = 'Aprobado (Pendiente)'; // Set to pending approval state
      payload.approvedAt = Timestamp.now();
      payload.firmaAutorizaNombre = autorizaNombre;
      payload.firmaAutorizaFirma = autorizaFirma;
    } else if (status === 'Rechazado') {
      payload.rejectionReason = rejectionReason;
    } else if (status === 'Pendiente') { // Undoing an approval
        payload.approvedAt = null;
        payload.firmaAutorizaNombre = '';
        payload.firmaAutorizaFirma = '';
    }
    await updateDoc(docRef, payload);
    revalidatePath('/financiera/viaticos/historial');
    revalidatePath(`/financiera/viaticos/${id}`);
    revalidatePath('/financiera/viaticos/gestion');
    return { success: true };
  } catch (error: any) {
    console.error("Error updating viatico status:", error);
    return { success: false, error: `Failed to update status. Details: ${error.message}` };
  }
}

export async function finalizeViaticoApproval(id: string): Promise<{ success: boolean; error?: string }> {
  const docRef = doc(db, 'viaticos', id);
  try {
    // Here you can decide the final status, e.g., 'Aprobado por Gerencia'
    // This logic might depend on who approved it, which can be stored during the initial approval step.
    await updateDoc(docRef, { status: 'Aprobado por Lider' });
    revalidatePath('/financiera/viaticos/gestion');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateViatico(id: string, data: ViaticosData): Promise<{ success: boolean; error?: string }> {
    const validation = ViaticosDataSchema.safeParse(data);
    if (!validation.success) {
        console.error("Viaticos update validation failed:", validation.error.format());
        return { success: false, error: "Validation failed" };
    }
    
    const docRef = doc(db, 'viaticos', id);
    try {
        const payloadToUpdate = {
            ...validation.data,
            status: 'Pendiente' as const, // Reset status to pending
            rejectionReason: '', // Clear rejection reason
            firmaAutorizaNombre: '', // Clear approval info
            firmaAutorizaFirma: '', // Clear approval info
        };

        await updateDoc(docRef, payloadToUpdate as any);

        revalidatePath('/financiera/viaticos/historial');
        revalidatePath(`/financiera/viaticos/${id}`);
        return { success: true };
    } catch (error: any) {
        console.error("Error updating viatico:", error);
        return { success: false, error: `Failed to update viatico. Details: ${error.message}` };
    }
}

// Actions for viaticos data table
export async function getViaticosData(): Promise<any[]> {
    try {
        const querySnapshot = await getDocs(collection(db, 'viaticosData'));
        const dynamicData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

        const dynamicMunicipios = new Set(dynamicData.map(d => d.municipio.toUpperCase()));

        // Combine static data for municipios that are not in the dynamic data
        const combinedData = [
            ...dynamicData,
            ...staticViaticosData.filter(staticItem => !dynamicMunicipios.has(staticItem.municipio.toUpperCase()))
        ];
        
        return combinedData;
    } catch (error) {
        console.error("Error getting viaticos data:", error);
        // Fallback to static data if firestore fails
        return staticViaticosData;
    }
}

export async function updateViaticoData(id: string, data: any): Promise<{ success: boolean; error?: string }> {
    if (!id) return { success: false, error: "ID is required to update viatico data." };
    try {
        const docRef = doc(db, 'viaticosData', id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            await updateDoc(docRef, data);
        } else {
            await setDoc(docRef, data);
        }

        revalidatePath('/financiera/tabla-viaticos');
        return { success: true };
    } catch (error: any) {
        console.error("Error upserting viatico data:", error);
        return { success: false, error: error.message };
    }
}

export async function addViaticoMunicipio(data: any): Promise<{ success: boolean, error?: string }> {
     try {
        await addDoc(collection(db, 'viaticosData'), data);
        revalidatePath('/financiera/tabla-viaticos');
        return { success: true };
    } catch (error: any) {
        console.error("Error adding viatico municipio:", error);
        return { success: false, error: error.message };
    }
}

export async function deleteViaticoMunicipio(id: string): Promise<{ success: boolean, error?: string }> {
     try {
        await deleteDoc(doc(db, 'viaticosData', id));
        revalidatePath('/financiera/tabla-viaticos');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting viatico municipio:", error);
        return { success: false, error: error.message };
    }
}

export async function getViaticosForApi(request: Request) {
    try {
      const { searchParams } = new URL(request.url);
      const estado = searchParams.get('estado') || undefined;
      const regional = searchParams.get('regional') || undefined;
      const q = searchParams.get('q')?.toLowerCase() || undefined;
  
      const allViaticos = await getViaticos();
  
      const filteredData = allViaticos.filter(v => {
          const estadoMatch = !estado || v.status === estado;
          const regionalMatch = !regional || v.regional === regional;
          const queryMatch = !q || 
              v.consecutivo?.toLowerCase().includes(q) ||
              v.nombreTrabajador?.toLowerCase().includes(q) ||
              v.items?.some(item => item.destino?.toLowerCase().includes(q));
          
          return estadoMatch && regionalMatch && queryMatch;
      });
  
      return filteredData;
    } catch (error) {
      console.error("Error in getViaticosForApi:", error);
      return [];
    }
}

export const calculateTotalViatico = (items: ViaticosData['items']) => {
    if (!items) return 0;
    return items.reduce((total, item) => total + (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0), 0);
};

export async function exportCsv(filters: { estado?: string, regional?: string, q?: string } = {}) {
    const { estado, regional, q } = filters;
    
    // Construct a query based on filters
    let viaticosQuery;
    const collectionRef = collection(db, 'viaticos');
    const conditions = [];

    if (estado && estado !== 'Todos') conditions.push(where('status', '==', estado));
    if (regional && regional !== 'Todos') conditions.push(where('regional', '==', regional));
    
    if (conditions.length > 0) {
        viaticosQuery = query(collectionRef, ...conditions, orderBy('fechaCreacion', 'desc'));
    } else {
        viaticosQuery = query(collectionRef, orderBy('fechaCreacion', 'desc'));
    }

    const querySnapshot = await getDocs(viaticosQuery);
    let allViaticos = querySnapshot.docs.map(doc => doc.data() as ViaticosData);

    // Apply text search filter after fetching
    if (q) {
        allViaticos = allViaticos.filter(v => 
            (v.consecutivo || '').toLowerCase().includes(q) ||
            (v.nombreTrabajador || '').toLowerCase().includes(q)
        );
    }

    const head = ['Consecutivo','Fecha','Solicitante','Regional','Total','Estado'];
    const lines = allViaticos.map(x => [
      x.consecutivo, 
      x.fecha ? format(new Date(x.fecha as any), 'yyyy-MM-dd') : '', 
      `"${x.nombreTrabajador}"`, 
      x.regional, 
      calculateTotalViatico(x.items), 
      x.status
    ].join(','));
    return [head.join(','), ...lines].join('\n');
}

    

    