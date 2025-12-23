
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
    { id: 'tecnico', name: "Técnico", description: "Acceso a módulos de gestión de actas, inventario y solicitudes.", permissions: ["view:inventory", "view:actas:historial", "view:actas:consultar", "create:acta", "create:acta_entrega_retiro", "view:actas_entrega_retiro:historial", "create:informe_tecnico", "view:informes_tecnicos:historial", "view:elab", "create:order", "view:tutorials", "view:presentations", "view:knowledge_base", "view:telepresencia", "view:directorio_interno", "use:generador_nomenclatura", "view:nomenclatura", "view:profile", "create:prestamo_solicitud"] },
    { id: 'gestor_inventario', name: "Gestor de Inventario", description: "Acceso completo a la gestión de inventario y productos.", permissions: ["view:remisiones", "create:remision", "manage:remisiones", "view:elab", "manage:products", "view:orders", "manage:reports", "manage:stock_in", "manage:stock_out", "view:stock", "view:inventory_reports"] },
    { id: 'financiero', name: "Financiero", description: "Acceso a la gestión y aprobación de viáticos.", permissions: ["create:viatico", "manage:viaticos", "view:viaticos:historial", "manage:viaticos_table"] },
    { id: 'lider_proceso', name: "Líder de Proceso", description: "Puede aprobar solicitudes de su equipo.", permissions: ["manage:viaticos", "approve:prestamos", "create:prestamo_solicitud", "view:prestamos:historial", "create:viatico", "view:viaticos:historial"] },
    { id: 'usuario', name: "Usuario Estándar", description: "Acceso limitado a solicitudes y consultas personales.", permissions: ["view:profile", "create:prestamo_solicitud"] }
];

const defaultPermissions: Permission[] = [
    // General
    { id: "view:dashboard", name: "Ver Dashboard", description: "Acceso a la página principal del dashboard." },
    { id: "view:profile", name: "Ver Perfil", description: "Permite ver y editar su propio perfil." },

    // Operaciones
    { id: "view:operaciones:planeador", name: "Ver Planeador Operativo", description: "Acceso al planeador de rutas y actividades." },

    // Actas
    { id: "view:actas:historial", name: "Ver Historial de Mantenimientos", description: "Acceso al historial de actas de mantenimiento." },
    { id: "view:actas:consultar", name: "Buscar Acta o Equipo", description: "Permite usar la búsqueda avanzada de actas." },
    { id: "create:acta", name: "Nueva Acta de Mantenimiento", description: "Permite crear nuevas actas de mantenimiento." },
    { id: "create:acta_entrega_retiro", name: "Nueva Acta Entrega/Retiro", description: "Permite generar actas para entrega/retiro de equipos." },
    { id: "view:actas_entrega_retiro:historial", name: "Historial de Entregas", description: "Acceso al historial de actas de entrega/retiro." },
    { id: "create:informe_tecnico", name: "Nuevo Informe Técnico", description: "Permite generar informes técnicos." },
    { id: "view:informes_tecnicos:historial", name: "Historial de Informes", description: "Acceso al historial de informes técnicos." },

    // Remisiones
    { id: "create:remision", name: "Crear Remisión", description: "Permite generar guías de remisión." },
    { id: "view:remisiones:historial", name: "Historial de Remisiones", description: "Acceso al historial de remisiones." },
    { id: "manage:remisiones", name: "Gestión Avanzada de Remisiones", description: "Permite gestionar el estado de remisiones pendientes." },

    // Viáticos y Reembolsos
    { id: 'view:financiero', name: 'Módulo Financiero', description: 'Acceso al módulo financiero.'},
    { id: "create:viatico", name: "Solicitar Viático", description: "Permite iniciar una nueva solicitud de viáticos." },
    { id: "manage:viaticos", name: "Aprobaciones de Viáticos", description: "Permite aprobar o rechazar solicitudes de viáticos." },
    { id: "view:viaticos:historial", name: "Historial de Solicitudes", description: "Acceso al historial de viáticos." },
    { id: "manage:viaticos_table", name: "Gestionar Tabla de Tarifas", description: "Permite editar las tarifas de viáticos." },
    { id: 'view:reembolsos', name: 'Ver Reembolsos', description: 'Permite ver los reembolsos de gastos.'},
    { id: 'create:reembolso', name: 'Crear Reembolso', description: 'Permite crear una nueva solicitud de reembolso.'},
    
    // Préstamos
    { id: "create:prestamo_solicitud", name: "Solicitar Préstamo", description: "Permite solicitar el préstamo de equipos." },
    { id: "view:prestamos:calendario", name: "Calendario de Disponibilidad", description: "Acceso al calendario de reservas." },
    { id: "view:prestamos:historial", name: "Historial de Préstamos", description: "Acceso al historial de préstamos." },
    { id: "manage:prestamos_entrega", name: "Gestionar Entregas", description: "Permite gestionar la entrega y devolución de equipos." },

    // Inventario
    { id: "view:inventory", name: "Inventario General", description: "Acceso al inventario general de TI." },
    { id: "view:inventory:telecom", name: "Ver Inventario de Telecom", description: "Permite visualizar el inventario de equipos de telecomunicaciones." },
    { id: "view:inventory:schedule", name: "Cronograma de Mantenimiento", description: "Acceso a la programación de mantenimientos." },
    
    // Tienda e-lab
    { id: "view:elab", name: "Catálogo de la Tienda", description: "Permite ver el catálogo y solicitar productos." },
    { id: "manage:products", name: "Administrar Productos (e-lab)", description: "Permite administrar el catálogo de la tienda." },
    { id: "view:orders", name: "Historial de Pedidos (e-lab)", description: "Acceso al historial de pedidos de la tienda." },
    { id: "manage:reports", name: "Reportes de Ventas (e-lab)", description: "Acceso a informes y estadísticas de ventas." },
    { id: "manage:stock_in", name: "Registrar Compras", description: "Permite registrar la entrada de stock por compra." },
    { id: "manage:stock_out", name: "Registrar Salidas", description: "Permite registrar la salida de repuestos." },
    { id: "view:inventory_reports", name: "Informes de Movimientos", description: "Acceso a los informes de inventario." },
    { id: 'manage:stock_transfer', name: 'Transferencias', description: 'Permite mover stock entre bodegas.' },
    { id: 'manage:stock_return', name: 'Devoluciones a Proveedor', description: 'Permite registrar devoluciones a proveedores.' },
    { id: 'manage:stock_salvage', name: 'Repuestos Recuperados', description: 'Permite reingresar al stock piezas recuperadas.' },


    // Capacitación
    { id: "view:course", name: "Curso de Inducción", description: "Acceso al curso de inducción." },
    { id: "view:tutorials", name: "Tutoriales y Guías", description: "Acceso a tutoriales y guías." },
    { id: "view:knowledge_base", name: "Asistente IA", description: "Permite usar el asistente de IA." },
    { id: "view:presentations", name: "Presentaciones", description: "Acceso a presentaciones de los módulos." },

    // Administración
    { id: "view:surveys", name: "Realizar Encuesta de Satisfacción", description: "Permite ver y responder la encuesta de satisfacción."},
    { id: "view:surveys:results", name: "Resultados de Encuestas", description: "Permite ver y analizar los resultados de las encuestas." },
    { id: "manage:surveys", name: "Administrar Encuestas", description: "Permite crear y gestionar las preguntas de las encuestas." },
    { id: "manage:users", name: "Usuarios del Portal", description: "Permite administrar los usuarios del portal." },
    { id: "manage:personnel", name: "Planta de Personal", description: "Permite administrar la base de datos del personal." },
    { id: "manage:process_leader", name: "Líderes de Proceso", description: "Permite configurar los líderes de proceso." },
    { id: "manage:permissions", name: "Permisos y Roles", description: "Permite definir roles y asignar permisos." },
    
    // Herramientas Corporativas
    { id: "view:telepresencia", name: "Agendar Telepresencia", description: "Acceso a la agenda para reserva de salas." },
    { id: "view:directorio_interno", name: "Directorio Telefónico", description: "Acceso al directorio de contactos." },
    { id: "use:generador_nomenclatura", name: "Generador Nomenclatura", description: "Permite usar la herramienta para generar nomenclaturas." },
    { id: "view:nomenclatura", name: "Estándar de Nomenclatura", description: "Permite consultar los estándares de nomenclatura." },
    { id: "manage:sedes", name: "Administrar Sedes", description: "Permite administrar las sedes de la organización." }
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

    

    
