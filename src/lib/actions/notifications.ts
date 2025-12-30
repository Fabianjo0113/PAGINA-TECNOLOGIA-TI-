
'use server';

import { db } from '@/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { addMonths, isPast, differenceInDays } from 'date-fns';
import { getActas } from './actas';

/**
 * Gets the count of orders with a 'pending' status.
 * @returns {Promise<number>} The number of pending orders.
 */
export async function getPendingOrdersCount(): Promise<number> {
  try {
    const q = query(collection(db, 'orders'), where('status', '==', 'pending'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  } catch (error) {
    console.error("Error fetching pending orders count: ", error);
    return 0;
  }
}

/**
 * Gets the count of maintenance acts that are due soon or overdue.
 * Due soon is defined as within 30 days.
 * @returns {Promise<number>} The number of upcoming or overdue maintenances.
 */
export async function getUpcomingMaintenanceCount(): Promise<number> {
  try {
    const actas = await getActas();
    const now = new Date();
    return actas.filter(acta => {
      if (!acta.fechaCreacion) return false;
      const proximoMantenimiento = addMonths(new Date(acta.fechaCreacion as string), 6);
      return isPast(proximoMantenimiento) || differenceInDays(proximoMantenimiento, now) <= 30;
    }).length;
  } catch (error) {
    console.error("Error fetching upcoming maintenance count: ", error);
    return 0;
  }
}

/**
 * Gets the count of remissions with a 'Pendiente' status.
 * @returns {Promise<number>} The number of pending remissions.
 */
export async function getPendingRemisionesCount(): Promise<number> {
  try {
    const q = query(collection(db, 'remisiones'), where('estado', '==', 'Pendiente'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  } catch (error) {
    console.error("Error fetching pending remisiones count: ", error);
    return 0;
  }
}

/**
 * Gets the count of equipment loan requests with a 'Pendiente' status.
 * @returns {Promise<number>} The number of pending loan requests.
 */
export async function getPendingPrestamosCount(): Promise<number> {
  try {
    const q = query(collection(db, 'prestamosEquipos'), where('status', '==', 'Pendiente'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  } catch (error) {
    console.error("Error fetching pending prestamos count: ", error);
    return 0;
  }
}

/**
 * Gets the count of viaticos (travel expense reports) that are pending approval.
 * @returns {Promise<number>} The number of pending viaticos.
 */
export async function getPendingViaticosCount(): Promise<number> {
  try {
    const q = query(collection(db, 'viaticos'), where('status', 'in', ['Pendiente', 'Aprobado por Lider']));
    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  } catch (error) {
    console.error("Error fetching pending viaticos count: ", error);
    return 0;
  }
}
