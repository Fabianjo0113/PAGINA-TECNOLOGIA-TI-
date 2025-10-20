
'use server';

import { db } from '@/lib/firebase';
import { OrderSchema, type OrderData, type RemisionData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, updateDoc, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { saveRemision } from './remisiones';

export async function saveOrder(data: OrderData): Promise<{ id?: string; orderNumber?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = OrderSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const counterRef = doc(db, 'counters', 'ordersConsecutivo');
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
      const newOrderRef = doc(collection(db, 'orders'));
      transaction.set(newOrderRef, orderPayload);
      
      if (counterSnap.exists()) transaction.update(counterRef, { currentValue: nextOrderValue });
      else transaction.set(counterRef, { currentValue: nextOrderValue });
      
      for (let i = 0; i < productSnaps.length; i++) {
        const productSnap = productSnaps[i];
        const item = validation.data.items[i];
        const newStock = productSnap.data().stock - item.quantity;
        transaction.update(productSnap.ref, { stock: newStock });
      }
      
      return newOrderRef.id;
    });

    revalidatePath('/elab');
    revalidatePath('/admin/elab/products');
    revalidatePath('/admin/elab/orders');
    
    return { id: newOrderId, orderNumber: orderNumberFormatted };

  } catch (error: any) {
    console.error("Error saving order with transaction: ", error);
    return { error: `Failed to save order. Details: ${error.message}` };
  }
}

export async function getOrders(userId?: string): Promise<(OrderData & { id: string })[]> {
  try {
    const ordersCollection = collection(db, 'orders');
    const q = userId 
      ? query(ordersCollection, where('userId', '==', userId), orderBy('createdAt', 'desc')) 
      : query(ordersCollection, orderBy('createdAt', 'desc'));
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: (data.createdAt as Timestamp)?.toDate(),
      } as OrderData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching orders: ", error);
    return [];
  }
}

export async function getOrder(id: string): Promise<(OrderData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'orders', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        createdAt: (data.createdAt as Timestamp)?.toDate(),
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
          };
          const remisionResult = await saveRemision(remisionData);
          if (remisionResult.id) {
            newRemisionId = remisionResult.id;
          } else {
            console.error("Failed to create remision for shipped order:", remisionResult.error);
          }
      }

      revalidatePath('/admin/elab/orders');
      revalidatePath(`/admin/elab/orders/${id}`);
      
      return { success: true, remisionId: newRemisionId };
  } catch (error: any) {
      console.error("Error updating order status: ", error);
      return { error: `Failed to update order status. Details: ${error.message}` };
  }
}
