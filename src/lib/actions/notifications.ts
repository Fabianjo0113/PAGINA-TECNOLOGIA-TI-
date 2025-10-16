'use server';

import { db } from '@/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { addMonths, isPast, differenceInDays } from 'date-fns';
import { getActas } from './actas';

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

export async function getUpcomingMaintenanceCount(): Promise<number> {
  try {
    const actas = await getActas();
    const now = new Date();
    return actas.filter(acta => {
      if (!acta.fechaCreacion) return false;
      const proximoMantenimiento = addMonths(new Date(acta.fechaCreacion), 6);
      return isPast(proximoMantenimiento) || differenceInDays(proximoMantenimiento, now) <= 30;
    }).length;
  } catch (error) {
    console.error("Error fetching upcoming maintenance count: ", error);
    return 0;
  }
}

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

export async function getPendingViaticosCount(): Promise<number> {
  try {
    const q = query(collection(db, 'viaticos'), where('status', '==', 'Pendiente'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  } catch (error) {
    console.error("Error fetching pending viaticos count: ", error);
    return 0;
  }
}
