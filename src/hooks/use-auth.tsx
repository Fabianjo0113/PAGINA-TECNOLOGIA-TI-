
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { useFirebase } from '@/firebase/provider';
import { useRouter } from 'next/navigation';
import { getUserProfile, getRolesAndPermissions } from '@/lib/actions/users';
import type { UserProfileData, RoleData, Permission } from '@/lib/schema';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

// The hardcoded admin email
const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';

interface AuthContextType {
    user: User | null;
    userProfile: UserProfileData | null;
    userPermissions: Set<string>;
    loading: boolean;
    logout: () => void;
    auth: ReturnType<typeof useFirebase>['auth'];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const { auth } = useFirebase();
    const [user, setUser] = useState<User | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);
    const [userPermissions, setUserPermissions] = useState<Set<string>>(new Set());
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    const fetchUserPermissions = useCallback(async (profile: UserProfileData | null): Promise<Set<string>> => {
        // Super-admin check (case-insensitive) based on email first
        if (profile?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
            return new Set(['*']);
        }

        if (!profile?.role) {
            return new Set<string>();
        }

        // Safely handle role, which could be a string, an array, null, or undefined
        const userRoleIds = (Array.isArray(profile.role) ? profile.role : (profile.role ? [profile.role] : []))
            .filter((r): r is string => !!r) // Ensure we only have non-empty strings
            .map(r => r.toLowerCase());

        // Also treat 'admistrador' as 'admin' for robustness
        const normalizedUserRoleIds = userRoleIds.map(r => r === 'admistrador' ? 'admin' : r);

        if (normalizedUserRoleIds.length === 0) {
            return new Set<string>();
        }

        try {
            const { roles: allRolesFromDB } = await getRolesAndPermissions();
            
            const userRolesData = allRolesFromDB.filter(dbRole => normalizedUserRoleIds.includes(dbRole.id.toLowerCase()));

            // Check if any of the user's roles is a super-admin role (has '*' permission)
            const isSuperAdmin = userRolesData.some(role => role.permissions.includes('*'));
            if (isSuperAdmin) {
                return new Set(['*']);
            }

            // Combine permissions from all roles
            const combinedPermissions = new Set<string>();
            userRolesData.forEach(role => {
                role.permissions.forEach(permission => {
                    combinedPermissions.add(permission);
                });
            });

            // Add individual permissions if they exist
            (profile.individualPermissions || []).forEach(permission => {
                combinedPermissions.add(permission);
            });

            return combinedPermissions;

        } catch (error) {
            console.error("Error calculating user permissions:", error);
            return new Set<string>(); // Return empty set on error
        }
    }, []);

    useEffect(() => {
        if (!auth) return;
        
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            setLoading(true);
            setUser(currentUser);

            if (currentUser) {
                let profile = await getUserProfile(currentUser.uid);
                
                if (!profile) {
                    const isSuperAdmin = currentUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
                    const nameParts = currentUser.displayName?.split(' ') || [];
                    
                    const newProfileData: Omit<UserProfileData, 'id'> = {
                        email: currentUser.email!,
                        displayName: currentUser.displayName || currentUser.email?.split('@')[0] || 'Nuevo Usuario',
                        photoURL: currentUser.photoURL || '',
                        createdAt: Timestamp.now(),
                        role: isSuperAdmin ? ['admin'] : ['usuario'],
                        firstName: nameParts[0] || '',
                        lastName: nameParts.slice(1).join(' '),
                        cargo: '',
                        location: '',
                        phoneNumber: '',
                        documentoIdentidad: '',
                        dependencia: '',
                        nombreSuperior: '',
                        cargoSuperior: '',
                        individualPermissions: [],
                    };

                    try {
                        const userDocRef = doc(db, 'users', currentUser.uid);
                        await setDoc(userDocRef, newProfileData);
                        
                        profile = {
                            id: currentUser.uid,
                            ...newProfileData,
                            createdAt: newProfileData.createdAt.toDate().toISOString(),
                        };
                    } catch (error) {
                         console.error("Failed to create user profile:", error);
                         profile = null;
                         const permissionError = new FirestorePermissionError({
                            path: doc(db, 'users', currentUser.uid).path,
                            operation: 'create',
                            requestResourceData: newProfileData,
                          });
                          errorEmitter.emit('permission-error', permissionError);
                    }
                }
                
                setUserProfile(profile);
                const permissions = await fetchUserPermissions(profile);
                setUserPermissions(permissions);
            } else {
                setUserProfile(null);
                setUserPermissions(new Set());
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, [auth, fetchUserPermissions]);


    const logout = async () => {
        if (!auth) return;
        try {
            await signOut(auth);
            router.push('/login');
        } catch (error) {
            console.error("Error signing out: ", error);
        }
    };

    return (
        <AuthContext.Provider value={{ user, userProfile, userPermissions, loading, logout, auth }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
