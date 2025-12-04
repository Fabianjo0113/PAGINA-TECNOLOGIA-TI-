

'use server';

import { db, auth } from '@/lib/firebase';
import { type UserProfileData, type PlantaPersonalData, UserProfileSchema, type RoleData, type Permission, RoleSchema } from '@/lib/schema';
import { collection, getDocs, doc, getDoc, Timestamp, orderBy, query, setDoc, updateDoc, where, limit, deleteDoc, writeBatch } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { sendPasswordResetEmail } from 'firebase/auth';
import { z } from 'zod';

// Hardcoded roles and permissions as a fallback/default
const defaultRoles: RoleData[] = [
    { id: 'admin', name: "Administrador", description: "Acceso total a todas las funcionalidades del sistema.", permissions: ["*"] },
    { id: 'tecnico', name: "Técnico de Soporte", description: "Acceso a módulos de gestión de actas, inventario y solicitudes.", permissions: ["view:inventory", "edit:inventory", "view:actas", "create:actas", "view:elab", "create:orders", "view:remisiones", "create:remisiones", "view:profile", "view:tutorials", "view:presentations", "view:knowledge_base"] },
    { id: 'gestor_inventario', name: "Gestor de Inventario", description: "Acceso completo a la gestión de inventario y productos.", permissions: ["view:inventory", "edit:inventory", "delete:inventory", "view:products", "edit:products"] },
    { id: 'financiero', name: "Financiero", description: "Acceso a la gestión y aprobación de viáticos.", permissions: ["view:viaticos", "approve:viaticos", "manage:viaticos_table"] },
    { id: 'lider_proceso', name: "Líder de Proceso", description: "Puede aprobar solicitudes de su equipo.", permissions: ["approve:viaticos", "approve:prestamos"] },
    { id: 'usuario', name: "Usuario Estándar", description: "Acceso limitado a solicitudes y consultas personales.", permissions: ["view:profile", "create:prestamo_solicitud"] }
];

const defaultPermissions: Permission[] = [
    { id: "view:inventory", name: "Ver Inventario", description: "Puede ver el listado de equipos." },
    { id: "edit:inventory", name: "Editar Inventario", description: "Puede crear y modificar registros de equipos." },
    { id: "delete:inventory", name: "Eliminar del Inventario", description: "Puede eliminar equipos del inventario." },
    { id: "create:actas", name: "Crear Actas", description: "Puede generar nuevas actas de mantenimiento o entrega." },
    { id: "view:actas", name: "Ver Actas", description: "Puede consultar el historial de todas las actas." },
    { id: "view:elab", name: "Ver Tienda e-lab", description: "Puede ver el catálogo de productos." },
    { id: "create:orders", name: "Crear Pedidos e-lab", description: "Puede realizar pedidos en la tienda e-lab." },
    { id: "view:remisiones", name: "Ver Remisiones", description: "Puede ver el historial de remisiones." },
    { id: "create:remisiones", name: "Crear Remisiones", description: "Puede crear nuevas guías de remisión." },
    { id: "view:viaticos", name: "Ver Viáticos", description: "Puede ver solicitudes de viáticos." },
    { id: "approve:viaticos", name: "Aprobar Viáticos", description: "Puede aprobar o rechazar solicitudes de viáticos." },
    { id: "manage:viaticos_table", name: "Gestionar Tabla Viáticos", description: "Puede editar la tabla de tarifas de viáticos." },
    { id: "view:products", name: "Ver Productos", description: "Puede ver el catálogo de productos de e-lab." },
    { id: "edit:products", name: "Editar Productos", description: "Puede editar los productos del catálogo de e-lab." },
    { id: "view:profile", name: "Ver Perfil", description: "Puede ver su propio perfil." },
    { id: "create:prestamo_solicitud", name: "Crear Solicitud Préstamo", description: "Puede solicitar el préstamo de equipos." },
    { id: "approve:prestamos", name: "Aprobar Préstamos", description: "Puede aprobar solicitudes de préstamo de equipos." },
    { id: "view:users", name: "Ver Usuarios", description: "Puede ver y gestionar usuarios del portal." },
    { id: "edit:permissions", name: "Editar Permisos", description: "Puede cambiar los roles y permisos de los usuarios." },
    { id: "view:tutorials", name: "Ver Tutoriales", description: "Puede acceder a los tutoriales de capacitación." },
    { id: "edit:tutorials", name: "Editar Tutoriales", description: "Puede crear y modificar tutoriales." },
    { id: "view:presentations", name: "Ver Presentaciones", description: "Puede ver las presentaciones del sistema." },
    { id: "edit:presentations", name: "Editar Presentaciones", description: "Puede crear y modificar presentaciones." },
    { id: "view:knowledge_base", name: "Usar IA de Soporte", description: "Puede interactuar con el asistente de IA." },
];

async function seedInitialData() {
    const rolesCollection = collection(db, 'roles');
    const permsCollection = collection(db, 'permissions');
    
    const rolesSnapshot = await getDocs(query(rolesCollection, limit(1)));
    if (rolesSnapshot.empty) {
        const batch = writeBatch(db);
        defaultRoles.forEach(role => {
            const docRef = doc(rolesCollection, role.id);
            batch.set(docRef, role);
        });
        await batch.commit();
    }

    const permsSnapshot = await getDocs(query(permsCollection, limit(1)));
    if (permsSnapshot.empty) {
        const batch = writeBatch(db);
        defaultPermissions.forEach(perm => {
            const docRef = doc(permsCollection, perm.id);
            batch.set(docRef, perm);
        });
        await batch.commit();
    }
}

export async function getRolesAndPermissions(): Promise<{ roles: RoleData[], permissions: Permission[] }> {
    await seedInitialData(); // Ensure data exists

    try {
        const rolesQuery = query(collection(db, 'roles'), orderBy('name'));
        const permissionsQuery = query(collection(db, 'permissions'), orderBy('name'));

        const [rolesSnapshot, permissionsSnapshot] = await Promise.all([
            getDocs(rolesQuery),
            getDocs(permissionsQuery)
        ]);

        const roles = rolesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as RoleData));
        const permissions = permissionsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Permission));

        return { roles, permissions };
    } catch (error) {
        console.error("Error fetching roles and permissions:", error);
        return { roles: defaultRoles, permissions: defaultPermissions }; // Fallback
    }
}


export async function saveRole(roleData: RoleData): Promise<{ success: boolean; error?: string }> {
    const validation = RoleSchema.safeParse(roleData);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }
    
    try {
        const docRef = doc(db, 'roles', roleData.id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return { success: false, error: "Ya existe un rol con ese ID." };
        }
        await setDoc(docRef, validation.data);
        revalidatePath('/admin/permisos');
        return { success: true };
    } catch (error: any) {
        console.error("Error saving role:", error);
        return { success: false, error: error.message };
    }
}


export async function getRoleById(roleId: string): Promise<RoleData | null> {
    try {
        const docRef = doc(db, 'roles', roleId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() } as RoleData;
        }
        return null;
    } catch (error) {
        console.error("Error fetching role by id:", error);
        return null;
    }
}

export async function updateRolePermissions(roleId: string, permissions: string[]): Promise<{ success: boolean, error?: string }> {
    if (!roleId) return { success: false, error: "Role ID is required." };
    try {
        const docRef = doc(db, 'roles', roleId);
        await updateDoc(docRef, { permissions });
        revalidatePath('/admin/permisos');
        revalidatePath(`/admin/permisos/${roleId}`);
        return { success: true };
    } catch (error: any) {
        console.error("Error updating role permissions:", error);
        return { success: false, error: error.message };
    }
}

export async function updateRoleDetails(roleId: string, data: { name: string; description: string }): Promise<{ success: boolean, error?: string }> {
    if (!roleId) return { success: false, error: "Role ID is required." };
    const validation = RoleSchema.pick({ name: true, description: true }).safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }

    try {
        const docRef = doc(db, 'roles', roleId);
        await updateDoc(docRef, validation.data);
        revalidatePath('/admin/permisos');
        return { success: true };
    } catch (error: any) {
        console.error("Error updating role details:", error);
        return { success: false, error: error.message };
    }
}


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

export async function findUserByEmail(email: string): Promise<UserProfileData | null> {
    if (!email) return null;
    try {
        const q = query(collection(db, 'users'), where('email', '==', email.toLowerCase()), limit(1));
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) return null;
        const docSnap = querySnapshot.docs[0];
        const data = docSnap.data();
        return {
            id: docSnap.id,
            ...data,
            createdAt: (data.createdAt as Timestamp)?.toDate(),
        } as UserProfileData;
    } catch (error) {
        console.error("Error finding user by email:", error);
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
    
    // Use a partial schema for validation on the server
    const validation = UserProfileSchema.partial().safeParse(data);
    if (!validation.success) {
      return { success: false, error: "Validation failed" };
    }

    const userDocRef = doc(db, 'users', uid);
    try {
        await updateDoc(userDocRef, validation.data);
        revalidatePath(`/admin/users/${uid}`);
        revalidatePath(`/admin/users/${uid}/edit`);
        revalidatePath('/admin/users');
        revalidatePath('/admin/permisos');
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
    // Always return a generic success message to prevent user enumeration
    return { success: true, message: 'Si existe una cuenta con este correo, se ha enviado un enlace para restablecer la contraseña.' };
  }
}

/**
 * Deletes a user profile from Firestore. Note: This does NOT delete the Firebase Auth user.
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
