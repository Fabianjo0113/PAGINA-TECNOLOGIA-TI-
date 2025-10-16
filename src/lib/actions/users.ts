'use server';

import { db, auth } from '@/lib/firebase';
import { type UserProfileData } from '@/lib/schema';
import { collection, getDocs, doc, getDoc, Timestamp, orderBy, query, setDoc, updateDoc, where, limit, deleteDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { sendPasswordResetEmail } from 'firebase/auth';

export async function getUsers(): Promise<UserProfileData[]> {
    try {
        const usersCollection = collection(db, 'users');
        const q = query(usersCollection, orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: (data.createdAt as Timestamp)?.toDate(),
            } as UserProfileData;
        });
    } catch (error) {
        console.error("Error fetching users: ", error);
        return [];
    }
}

export async function getUserProfile(uid: string): Promise<UserProfileData | null> {
    if (!uid) return null;
    try {
        const userDocRef = doc(db, 'users', uid);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
            const data = userDocSnap.data();
            return {
                id: userDocSnap.id,
                ...data,
                createdAt: (data.createdAt as Timestamp)?.toDate(),
            } as UserProfileData;
        }
        return null;
    } catch (error) {
        console.error("Error fetching user profile:", error);
        return null;
    }
}

export async function updateUserProfileByAdmin(uid: string, data: Partial<UserProfileData>): Promise<{ success: boolean; error?: string }> {
    if (!uid) return { success: false, error: 'User ID is required.' };
    const userDocRef = doc(db, 'users', uid);
    try {
        await updateDoc(userDocRef, data);
        revalidatePath(`/admin/users/${uid}`);
        revalidatePath(`/admin/users/${uid}/edit`);
        revalidatePath('/admin/users');
        return { success: true };
    } catch (error: any) {
        console.error("Error updating user profile by admin:", error);
        return { success: false, error: error.message };
    }
}

export async function findUserByCedula(cedula: string): Promise<(UserProfileData & { id: string }) | null> {
    if (!cedula || cedula.trim() === '') return null;
    try {
        const q = query(collection(db, 'users'), where('documentoIdentidad', '==', cedula.trim()), limit(1));
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) return null;
        const userDoc = querySnapshot.docs[0];
        const data = userDoc.data();
        return {
            id: userDoc.id,
            ...data,
            createdAt: (data.createdAt as Timestamp)?.toDate(),
        } as UserProfileData & { id: string };
    } catch (error) {
        console.error("Error fetching user by cedula: ", error);
        return null;
    }
}

export async function ensureUserProfileExists(user: { uid: string; email: string | null; displayName: string | null; photoURL: string | null; }) {
    if (!user.uid) return;
    const userDocRef = doc(db, 'users', user.uid);
    const userDocSnap = await getDoc(userDocRef);

    if (!userDocSnap.exists()) {
        const nameParts = user.displayName?.split(' ') || [];
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ');

        await setDoc(userDocRef, {
            email: user.email,
            displayName: user.displayName || user.email?.split('@')[0] || 'Nuevo Usuario',
            photoURL: user.photoURL || '',
            createdAt: Timestamp.now(),
            cargo: '',
            location: '',
            phoneNumber: '',
            firstName: firstName,
            lastName: lastName,
        });
    }
}

export async function sendPasswordResetLink(email: string): Promise<{ success: boolean; message: string }> {
  try {
    await sendPasswordResetEmail(auth, email);
    return { success: true, message: 'Si existe una cuenta con este correo, se ha enviado un enlace para restablecer la contraseña.' };
  } catch (error: any) {
    console.error("Password reset error:", error);
    return { success: true, message: 'Si existe una cuenta con este correo, se ha enviado un enlace para restablecer la contraseña.' };
  }
}

export async function deleteUserProfile(uid: string): Promise<{ success: boolean; error?: string }> {
    try {
        const docRef = doc(db, 'users', uid);
        await deleteDoc(docRef);
        revalidatePath('/admin/users');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}
