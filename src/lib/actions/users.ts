
'use server';

import { db, auth } from '@/lib/firebase';
import { type UserProfileData, type PlantaPersonalData, UserProfileSchema, type RoleData, type Permission, RoleSchema } from '@/lib/schema';
import { collection, getDocs, doc, getDoc, Timestamp, orderBy, query, setDoc, updateDoc, where, limit, deleteDoc, writeBatch } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { sendPasswordResetEmail } from 'firebase/auth';
import { z } from 'zod';
import { navConfig } from '../nav-config';
import type { Extension } from '@/lib/data';
import { toISOStringOrNull } from './utils';
import { FirestorePermissionError } from '@/firebase/errors';

const getAllPermissionsFromNav = (items: any[]): Permission[] => {
    const permissions: Permission[] = [];
    const seen = new Set<string>();

    const recurse = (subItems: any[]) => {
        for (const item of subItems) {
            // Check for permission on the item itself
            if (item.permissions && !seen.has(item.permissions)) {
                permissions.push({
                    id: item.permissions,
                    name: item.label,
                    description: `Acceso al módulo ${'' + item.label}`,
                });
                seen.add(item.permissions);
            }
            // Recurse into subItems
            if (item.subItems) {
                recurse(item.subItems);
            }
        }
    };
    recurse(items);
    return permissions;
};


// Hardcoded roles and permissions as a fallback/default
export const defaultRoles: RoleData[] = [
    { id: 'admin', name: "Administrador", description: "Acceso total a todas las funcionalidades del sistema.", permissions: ["*"] },
    { id: 'tecnico', name: "Técnico", description: "Acceso a módulos de gestión de actas, inventario y solicitudes.", permissions: ["view:inventory", "view:actas:historial", "view:actas:consultar", "create:acta", "create:acta_entrega_retiro", "view:actas_entrega_retiro:historial", "create:informe_tecnico", "view:informes_tecnicos:historial", "view:elab", "create:order", "view:tutorials", "view:presentations", "view:knowledge_base", "view:telepresencia", "view:directorio_interno", "use:generador_nomenclatura", "view:nomenclatura", "view:profile", "create:prestamo_solicitud"] },
    { id: 'gestor_inventario', name: "Gestor de Inventario", description: "Acceso a la gestión de inventario y la tienda e-lab.", permissions: ["view:remisiones", "create:remision", "manage:remisiones", "view:elab", "manage:products", "view:orders", "manage:reports", "manage:stock_in", "manage:stock_out", "view:stock", "view:inventory_reports"] },
    { id: 'financiero', name: "Financiero", description: "Acceso a la gestión y aprobación de viáticos.", permissions: ["create:viatico", "manage:viaticos", "view:viaticos:historial", "manage:viaticos_table"] },
    { id: 'lider_proceso', name: "Líder de Proceso", description: "Puede aprobar solicitudes de su equipo.", permissions: ["view:portal-regional", "manage:viaticos", "approve:prestamos", "create:prestamo_solicitud", "view:prestamos:historial", "create:viatico", "view:viaticos:historial", "view:operaciones:programador"] },
    { id: 'usuario', name: "Usuario Estándar", description: "Acceso limitado a solicitudes y consultas personales.", permissions: ["view:dashboard", "view:profile", "create:prestamo_solicitud"] }
];

const defaultPermissions: Permission[] = getAllPermissionsFromNav(navConfig);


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
    try {
        const rolesCollection = collection(db, 'roles');
        const permissionsQuery = collection(db, 'permissions');

        const [rolesSnapshot, permissionsSnapshot] = await Promise.all([
            getDocs(rolesQuery),
            getDocs(permissionsQuery)
        ]);

        let roles = rolesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as RoleData));
        let permissions = permissionsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Permission));

        // If collections are empty, seed them and refetch
        if (roles.length === 0 || permissions.length === 0) {
            await seedInitialData();
            const [refetchedRoles, refetchedPermissions] = await Promise.all([
                getDocs(rolesQuery),
                getDocs(permissionsQuery)
            ]);
            roles = refetchedRoles.docs.map(doc => ({ id: doc.id, ...doc.data() } as RoleData));
            permissions = refetchedPermissions.docs.map(doc => ({ id: doc.id, ...doc.data() } as Permission));
        }

        // Sort in code
        roles.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        permissions.sort((a, b) => (a.name || '').localeCompare(b.name || ''));

        return { roles, permissions };
    } catch (error) {
        console.error("Error fetching roles and permissions, falling back to defaults:", error);
        return { roles: defaultRoles, permissions: getAllPermissionsFromNav(navConfig) }; 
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
        revalidatePath(`/admin/permisos/${'' + roleId}`);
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

export async function createUserProfile(uid: string, data: Omit<UserProfileData, 'id'|'createdAt'>): Promise<{ success: boolean; error?: string }> {
    const validation = UserProfileSchema.omit({ id: true, createdAt: true }).safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }
    
    try {
        const userDocRef = doc(db, 'users', uid);
        await setDoc(userDocRef, {
            ...validation.data,
            createdAt: Timestamp.now(),
        });
        revalidatePath('/admin/users'); // Revalidate the path
        return { success: true };
    } catch (error: any) {
        console.error("Error creating user profile:", error);
        return { success: false, error: error.message };
    }
}

export async function getUsers(): Promise<UserProfileData[]> {
    try {
        const usersCollection = collection(db, 'users');
        const q = query(usersCollection);
        const querySnapshot = await getDocs(q);
        
        const users = querySnapshot.docs.map(doc => {
            const data = doc.data();
            
            // Ensure `role` exists and is an array for consistency
            let role = data.role;
            if (!role) {
                role = ['usuario']; // Default to 'usuario' if missing
            } else if (!Array.isArray(role)) {
                role = [String(role)]; // Convert to array if it's a single string
            }

            return {
                id: doc.id,
                ...data,
                role: role,
                createdAt: toISOStringOrNull(data.createdAt),
            } as UserProfileData;
        });

        // Sort in code
        users.sort((a, b) => {
            const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return dateB - dateA;
        });

        return users;
    } catch (error) {
        console.error("Error fetching users: ", error);
        return [];
    }
}

/**
 * Retrieves a single user profile from Firestore by their UID.
 * Ensures the user profile has a `role` property defined as an array.
 * @param {string} uid - The user's unique ID.
 * @returns {Promise<UserProfileData | null>} A promise that resolves to the user's profile data or null if not found.
 */
export async function getUserProfile(uid: string): Promise<UserProfileData | null> {
    if (!uid) return null;
    const userDocRef = doc(db, 'users', uid);
    try {
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
            const data = userDocSnap.data();

            // Ensure `role` exists and is an array for consistency
            let role = data.role;
            if (!role) {
                role = ['usuario'];
            } else if (!Array.isArray(role)) {
                role = [String(role)];
            }
            
            return {
                id: userDocSnap.id,
                ...data,
                role: role,
                createdAt: toISOStringOrNull(data.createdAt),
            } as UserProfileData;
        }
        return null;
    } catch (error: any) {
        if (error.code === 'permission-denied') {
            const permissionError = new FirestorePermissionError({
                path: userDocRef.path,
                operation: 'get',
            });
            console.error(permissionError.message);
        } else {
            console.error("Error fetching user profile:", error);
        }
        return null;
    }
}

export async function findUserByEmail(email: string): Promise<UserProfileData | null> {
    if (!email) return null;
    try {
        const usersRef = collection(db, "users");
        const q = query(usersRef, where("email", "==", email.trim().toLowerCase()), limit(1));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            return null;
        }
        
        const docSnap = querySnapshot.docs[0];
        const data = docSnap.data();
        return {
            id: docSnap.id,
            ...data,
            createdAt: toISOStringOrNull(data.createdAt),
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
        const querySnapshot = await getDocs(collection(db, 'planta-personal'));
        const userDoc = querySnapshot.docs.find(doc => doc.data().identificacion === cedula.trim());

        if (!userDoc) return null;
        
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
    try {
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
                role: ['usuario'],
            });
        }
    } catch (error) {
        console.error("Error in ensureUserProfileExists:", error);
        // Re-throw the error to be caught by the calling function
        throw error;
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

export async function getExtensions(): Promise<Extension[]> {
    try {
        const users = await getUsers();
        const extensions: Extension[] = users.map((user, index) => ({
            id: user.id ? parseInt(user.id.replace(/\D/g, '').slice(0, 9), 10) : index,
            name: user.displayName || user.email || 'Usuario Desconocido',
            department: user.cargo || 'No especificado',
            extension: user.phoneNumber || 'N/A',
            celular: user.phoneNumber || 'N/A',
            location: user.location || 'No especificado',
            address: user.location || 'No especificado',
            regional: user.regional as Extension['regional'] || 'No especificado',
            imageUrl: user.photoURL || `https://i.ibb.co/LQrM2Th/image.png`,
        }));
        return extensions;
    } catch (error) {
        console.error("Error fetching users for extensions:", error);
        return [];
    }
}
