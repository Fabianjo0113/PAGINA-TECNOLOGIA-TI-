
'use server';

import { db } from '@/lib/firebase';
import { PrestamoEquipoDataSchema, type PrestamoEquipoData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, updateDoc, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';

const toISOorNull = (date: any): string | null => {
    if (!date) return null; // Return null if the date is falsy
    if (date instanceof Timestamp) {
        return date.toDate().toISOString();
    }
    if (date instanceof Date) {
        return date.toISOString();
    }
    return null;
};


export async function savePrestamoEquipo(data: PrestamoEquipoData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = PrestamoEquipoDataSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const counterRef = doc(db, 'counters', 'prestamosConsecutivo');
  let consecutivoFormattedForToast = 'N/A';

  try {
    const newPrestamoId = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      let nextValue = 1;
      if (counterSnap.exists()) {
        nextValue = (counterSnap.data().currentValue || 0) + 1;
      }

      const consecutivo = `PREST-${String(nextValue).padStart(5, '0')}`;
      consecutivoFormattedForToast = consecutivo;
      
      const newPrestamoRef = doc(collection(db, 'prestamosEquipos'));
      
      const payload = {
        ...validation.data,
        consecutivo: consecutivo,
        fechaSolicitud: Timestamp.now(),
        fechaPrestamo: validation.data.fechaPrestamo ? Timestamp.fromDate(new Date(validation.data.fechaPrestamo as string)) : null,
        fechaDevolucion: validation.data.fechaDevolucion ? Timestamp.fromDate(new Date(validation.data.fechaDevolucion as string)) : null,
        fechaInicio: validation.data.fechaInicio ? Timestamp.fromDate(new Date(validation.data.fechaInicio as string)) : null,
        fechaFin: validation.data.fechaFin ? Timestamp.fromDate(new Date(validation.data.fechaFin as string)) : null,
      };

      transaction.set(newPrestamoRef, payload);

      if (counterSnap.exists()) {
        transaction.update(counterRef, { currentValue: nextValue });
      } else {
        transaction.set(counterRef, { currentValue: nextValue });
      }

      return newPrestamoRef.id;
    });

    revalidatePath('/prestamos/historial');
    revalidatePath(`/prestamos/${newPrestamoId}`);
    revalidatePath('/prestamos/entregas');
    return { id: newPrestamoId, consecutivoPlaceholder: consecutivoFormattedForToast };

  } catch (error: any) {
    console.error("Error saving prestamo:", error);
    return { error: `Failed to save prestamo. Details: ${error.message}` };
  }
}


export async function getPrestamosEquipos(
    filter?: { userId: string; userRoles: string[], userName: string }
): Promise<(PrestamoEquipoData & { id: string })[]> {
    try {
        const prestamosCollection = collection(db, 'prestamosEquipos');
        const q = query(prestamosCollection); // Fetch all
        const querySnapshot = await getDocs(q);

        let allPrestamos = querySnapshot.docs.map(doc => {
            const docData = doc.data();
            return {
                id: doc.id,
                ...docData,
                fechaSolicitud: toISOorNull(docData.fechaSolicitud),
                fechaPrestamo: toISOorNull(docData.fechaPrestamo),
                fechaInicio: toISOorNull(docData.fechaInicio),
                fechaFin: toISOorNull(docData.fechaFin),
                fechaAprobacion: toISOorNull(docData.fechaAprobacion),
                fechaDevolucion: toISOorNull(docData.fechaDevolucion),
            } as unknown as PrestamoEquipoData & { id: string };
        });

        // Filter in code
        if (filter) {
            const isAdmin = filter.userRoles.includes('admin');
            const isLider = filter.userRoles.includes('lider_proceso');

            if (!isAdmin && !isLider) {
                // Regular user sees only their own requests
                allPrestamos = allPrestamos.filter(p => p.solicitanteNombre === filter.userName);
            } else if (isLider) {
                // Lider sees their own and those where they are the superior
                allPrestamos = allPrestamos.filter(p => p.solicitanteNombre === filter.userName || p.nombreSuperior === filter.userName);
            }
            // Admin sees all, so no filter applied
        }
        
        // Sort in code
        allPrestamos.sort((a, b) => (new Date(b.fechaSolicitud as string).getTime() || 0) - (new Date(a.fechaSolicitud as string).getTime() || 0));
        return allPrestamos;

    } catch (error) {
        console.error("Error fetching prestamos: ", error);
        return [];
    }
}

export async function getPrestamosEntregados(): Promise<(PrestamoEquipoData & { id: string })[]> {
  try {
      const prestamosCollection = collection(db, 'prestamosEquipos');
      const q = query(prestamosCollection);
      const querySnapshot = await getDocs(q);
      
      const prestamos = querySnapshot.docs.map(doc => {
          const data = doc.data();
          return {
              id: doc.id,
              ...data,
              fechaSolicitud: toISOorNull(data.fechaSolicitud),
              fechaPrestamo: toISOorNull(data.fechaPrestamo),
              fechaInicio: toISOorNull(data.fechaInicio),
              fechaFin: toISOorNull(data.fechaFin),
              fechaAprobacion: toISOorNull(data.fechaAprobacion),
              fechaDevolucion: toISOorNull(data.fechaDevolucion),
          } as unknown as PrestamoEquipoData & { id: string };
      }).filter(p => ['Pendiente', 'Aprobado', 'Entregado'].includes(p.status));
      
      return prestamos.sort((a, b) => (new Date(b.fechaSolicitud!).getTime() || 0) - (new Date(a.fechaSolicitud!).getTime() || 0));

  } catch (error) {
    console.error("Error fetching active loans: ", error);
    return [];
  }
}

export async function getPrestamoEquipo(id: string): Promise<(PrestamoEquipoData & { id: string }) | null> {
    try {
        const docRef = doc(db, 'prestamosEquipos', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            return {
                id: docSnap.id,
                ...data,
                fechaSolicitud: toISOorNull(data.fechaSolicitud),
                fechaPrestamo: toISOorNull(data.fechaPrestamo),
                fechaInicio: toISOorNull(data.fechaInicio),
                fechaFin: toISOorNull(data.fechaFin),
                fechaAprobacion: toISOorNull(data.fechaAprobacion),
                fechaDevolucion: toISOorNull(data.fechaDevolucion),
                fechaCreacion: toISOorNull(data.fechaCreacion),
            } as unknown as PrestamoEquipoData & { id: string };
        }
        return null;
    } catch (error) {
        console.error("Error fetching prestamo:", error);
        return null;
    }
}

export async function updatePrestamoStatus(
  id: string,
  status: NonNullable<PrestamoEquipoData['status']>,
  details?: Partial<PrestamoEquipoData>
): Promise<{ success: boolean; error?: string }> {
  if (!id) {
    return { success: false, error: 'Loan ID is required.' };
  }

  try {
    const docRef = doc(db, 'prestamosEquipos', id);
    
    const updatePayload: any = { status };

    if (details) {
      for (const [key, value] of Object.entries(details)) {
        if (value !== undefined) {
          if (['fechaAprobacion', 'fechaDevolucion'].includes(key) && value instanceof Date) {
            updatePayload[key] = Timestamp.fromDate(value);
          } else {
            updatePayload[key] = value;
          }
        }
      }
    }
    
    await updateDoc(docRef, updatePayload);

    revalidatePath('/prestamos/historial');
    revalidatePath(`/prestamos/${id}`);
    revalidatePath('/prestamos/entregas');
    
    return { success: true };
  } catch (error: any) {
    console.error("Error updating prestamo status:", error);
    return { success: false, error: `Failed to update status. Details: ${error.message}` };
  }
}
