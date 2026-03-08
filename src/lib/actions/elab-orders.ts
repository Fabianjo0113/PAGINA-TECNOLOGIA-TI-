
'use server';

import { OrderSchema, type OrderData, type RemisionData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, updateDoc, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { saveRemision } from './remisiones';
import { getClientFirestore } from './common';

const toISOStringOrNull = (date: any): string | null => {
    if (!date) return null;
    if (date instanceof Timestamp) return date.toDate().toISOString();
    if (date instanceof Date) return date.toISOString();
    if (typeof date === 'string' || typeof date === 'number') {
        const d = new Date(date);
        if (!isNaN(d.getTime())) return d.toISOString();
    }
    return null;
};

export async function saveOrder(data: OrderData): Promise<{ id?: string; orderNumber?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = OrderSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const db = await getClientFirestore();
  const counterRef = doc(db, 'counters', 'ordersConsecutivo');
  const ordersCollectionRef = collection(db, 'orders');
  let orderNumberFormatted = 'N/A';

  try {
    const newOrderId = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      const productRefs = validation.data.items.map(item => doc(db, 'products', item.id));
      const productSnaps = await Promise.all(productRefs.map(ref => transaction.get(ref)));
      
      let nextOrderValue = 1;
      if (counterSnap.exists()) {
        nextOrderValue = (counterSnap.data().currentValue || 0) + 1;
      }
      orderNumberFormatted = `ORD-${String(nextOrderValue).padStart(6, '0')}`;
      
      for (let i = 0; i < productSnaps.length; i++) {
        const productSnap = productSnaps[i];
        const item = validation.data.items[i];
        if (!productSnap.exists()) throw new Error(`Producto con ID ${item.id} no encontrado.`);
        const currentStock = productSnap.data().stock;
        if (currentStock < item.quantity) throw new Error(`Stock insuficiente para el producto ${item.name}.`);
      }

      const orderPayload = { ...validation.data, orderNumber: orderNumberFormatted, createdAt: Timestamp.now() };
      const newOrderRef = doc(ordersCollectionRef);
      transaction.set(newOrderRef, orderPayload);
      
      if (counterSnap.exists()) transaction.update(counterRef, { currentValue: nextOrderValue });
      else transaction.set(counterRef, { currentValue: nextOrderValue });
      
      for (let i = 0; i < productSnaps.length; i++) {
        const productSnap = productSnaps[i];
        const item = validation.data.items[i];
        const newStock = productSnap.data().stock - item.quantity;
        transaction.update(productSnap.ref, { stock: newStock });
      }

      // If the order came from a task, update the task
      if (orderPayload.sourceTaskId) {
        const taskRef = doc(db, 'tasks', orderPayload.sourceTaskId);
        transaction.update(taskRef, {
            status: 'EN ESPERA',
            resolutionDetails: `Pedido de repuestos realizado (Orden #${orderNumberFormatted}). Esperando envío.`
        });
      }
      
      return newOrderRef.id;
    });

    revalidatePath('/dashboard/elab');
    revalidatePath('/dashboard/admin/elab/products');
    revalidatePath('/dashboard/admin/elab/orders');
    revalidatePath('/operaciones/planeador');
    
    return { id: newOrderId, orderNumber: orderNumberFormatted };

  } catch (error: any) {
    console.error("Error saving order with transaction: ", error);
    if (error.code === 'permission-denied') {
        console.error(`PERMISSION DENIED on server action saveOrder for path: orders`);
        return { error: 'Error de permisos al guardar el pedido.' };
    }
    return { error: `Failed to save order. Details: ${error.message}` };
  }
}

export async function getOrders(userId?: string): Promise<(OrderData & { id: string })[]> {
  const db = await getClientFirestore();
  try {
    const ordersCollection = collection(db, 'orders');
    const q = query(ordersCollection); // No orderBy
    
    const querySnapshot = await getDocs(q);
    let data = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: toISOStringOrNull(data.createdAt),
      } as OrderData & { id: string };
    });

    if (userId) {
        data = data.filter(order => order.userId === userId);
    }
    
    // Sort in code
    data.sort((a,b) => new Date(b.createdAt as string).getTime() - new Date(a.createdAt as string).getTime());
    return data;
    
  } catch (error) {
    console.error("Error fetching orders: ", error);
    return [];
  }
}

export async function getOrder(id: string): Promise<(OrderData & { id: string }) | null> {
  const db = await getClientFirestore();
  try {
    const docRef = doc(db, 'orders', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        createdAt: toISOStringOrNull(data.createdAt),
      } as OrderData & { id: string };
    }
    return null;
  } catch (error) {
    console.error("Error fetching order: ", error);
    return null;
  }
}

export async function updateOrderStatus(
  id: string, 
  status: OrderData['status'], 
  dispatcher: { name: string; cedula: string },
  reason?: string
): Promise<{ success?: boolean; error?: string, remisionId?: string }> {
  const db = await getClientFirestore();
  const docRef = doc(db, 'orders', id);
  try {
      const orderSnap = await getDoc(docRef);
      if (!orderSnap.exists()) {
          return { error: "Pedido no encontrado." };
      }
      const orderData = orderSnap.data() as OrderData;

      const updatePayload: { status: OrderData['status'], cancellationReason?: string } = { status };
      if (status === 'cancelled') {
          updatePayload.cancellationReason = reason || 'No se especificó un motivo.';
      }
      
      await updateDoc(docRef, updatePayload as any);

      let newRemisionId: string | undefined = undefined;
      if (status === 'shipped') {
          const remisionData: RemisionData = {
              origen: 'Bodega Principal',
              destino: `${orderData.shippingAddress.address}, ${orderData.shippingAddress.city}`,
              fechaSolicitud: new Date(),
              tiposItems: { equipos: true, facturas: false, otros: false },
              elementos: orderData.items.map(item => ({
                  serial: item.id,
                  cantidad: item.quantity,
                  descripcion: item.name
              })),
              observaciones: `Remisión para pedido #${orderData.orderNumber}. Despachado por: ${dispatcher.name} (C.C: ${dispatcher.cedula}).`,
              entregaNombre: dispatcher.name,
              entregaCC: dispatcher.cedula,
              estado: 'Pendiente',
              entregaFirma: '',
              recibeNombre: '',
              recibeCC: '',
              recibeFirma: ''
          };
          const remisionResult = await saveRemision(remisionData);
          if (remisionResult.id) {
            newRemisionId = remisionResult.id;
          } else {
            console.error("Failed to create remision for shipped order:", remisionResult.error);
          }
      }

      revalidatePath('/dashboard/admin/elab/orders');
      revalidatePath(`/dashboard/admin/elab/orders/${id}`);
      
      return { success: true, remisionId: newRemisionId };
  } catch (error: any) {
      console.error("Error updating order status: ", error);
      if (error.code === 'permission-denied') {
          console.error(`PERMISSION DENIED on server action updateOrderStatus for path: ${docRef.path}`);
          return { error: "Error de permisos al actualizar el pedido." };
      }
      return { error: `Failed to update order status. Details: ${error.message}` };
  }
}
