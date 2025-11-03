
'use server';

import { db, auth } from '@/lib/firebase';
import { type UserProfileData, type PlantaPersonalData } from '@/lib/schema';
import { collection, getDocs, doc, getDoc, Timestamp, orderBy, query, setDoc, updateDoc, where, limit, deleteDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { sendPasswordResetEmail } from 'firebase/auth';

/**
 * Retrieves a list of all user profiles from Firestore.
 * @returns {Promise<UserProfileData[]>} A promise that resolves to an array of user profiles.
 */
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

/**
 * Retrieves a single user profile from Firestore by their UID.
 * @param {string} uid - The user's unique ID.
 * @returns {Promise<UserProfileData | null>} A promise that resolves to the user's profile data or null if not found.
 */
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

/**
 * Updates a user's profile information by an administrator.
 * @param {string} uid - The UID of the user to update.
 * @param {Partial<UserProfileData>} data - The partial data to update in the user's profile.
 * @returns {Promise<{ success: boolean; error?: string }>} An object indicating success or failure.
 */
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

/**
 * Finds a user by their national ID card number (cédula).
 * @param {string} cedula - The ID card number to search for.
 * @returns {Promise<(UserProfileData & { id: string }) | null>} A promise that resolves to the user profile or null if not found.
 */
export async function findUserByCedula(cedula: string): Promise<(UserProfileData & { id: string }) | null> {
    if (!cedula || cedula.trim() === '') return null;
    try {
        const q = query(collection(db, 'planta-personal'), where('identificacion', '==', cedula.trim()), limit(1));
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) return null;
        const userDoc = querySnapshot.docs[0];
        const data = userDoc.data();
        return {
            id: userDoc.id,
            ...data,
        } as unknown as UserProfileData & { id: string };
    } catch (error) {
        console.error("Error fetching user by cedula: ", error);
        return null;
    }
}

/**
 * Ensures a user profile document exists in Firestore. If not, it creates one with basic information.
 * @param {object} user - The Firebase Auth user object.
 * @param {string} user.uid - User's unique ID.
 * @param {string | null} user.email - User's email.
 * @param {string | null} user.displayName - User's display name.
 * @param {string | null} user.photoURL - User's photo URL.
 * @returns {Promise<void>}
 */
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
            role: 'usuario',
        });
    }
}

/**
 * Sends a password reset link to the specified email address.
 * @param {string} email - The user's email address.
 * @returns {Promise<{ success: boolean; message: string }>} An object indicating the result of the operation.
 */
export async function sendPasswordResetLink(email: string): Promise<{ success: boolean; message: string }> {
  try {
    await sendPasswordResetEmail(auth, email);
    return { success: true, message: 'Si existe una cuenta con este correo, se ha enviado un enlace para restablecer la contraseña.' };
  } catch (error: any) {
    console.error("Password reset error:", error);
    return { success: true, message: 'Si existe una cuenta con este correo, se ha enviado un enlace para restablecer la contraseña.' };
  }
}

/**
 * Deletes a user profile from Firestore.
 * @param {string} uid - The UID of the user to delete.
 * @returns {Promise<{ success: boolean; error?: string }>} An object indicating success or failure.
 */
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

export async function findPersonalByEmail(email: string): Promise<(PlantaPersonalData & { id: string }) | null> {
    if (!email) return null;
    try {
        const q = query(collection(db, 'planta-personal'), where('correo', '==', email.toLowerCase()), limit(1));
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) return null;
        const docSnap = querySnapshot.docs[0];
        const data = docSnap.data();
        return {
            id: docSnap.id,
            ...data,
            fechaContrato: (data.fechaContrato as Timestamp)?.toDate(),
            fechaVencimiento: (data.fechaVencimiento as Timestamp)?.toDate(),
        } as PlantaPersonalData & { id: string };
    } catch (error) {
        console.error("Error finding personal by email:", error);
        return null;
    }
}

export async function getPlantaPersonal(): Promise<(PlantaPersonalData & { id: string })[]> {
    try {
        const collectionRef = collection(db, 'planta-personal');
        const q = query(collectionRef, orderBy('nombres', 'asc'));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                fechaContrato: (data.fechaContrato as Timestamp)?.toDate(),
                fechaVencimiento: (data.fechaVencimiento as Timestamp)?.toDate(),
                createdAt: (data.createdAt as Timestamp)?.toDate(),
            } as PlantaPersonalData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching personal list: ", error);
        return [];
    }
}
