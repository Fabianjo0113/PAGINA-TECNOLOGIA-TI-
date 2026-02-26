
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

export function AuthProvider({ children }: { children: ReactNode }) {
    const { auth } = useFirebase();
    const [user, setUser] = useState<User | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);
    const [userPermissions, setUserPermissions] = useState<Set<string>>(new Set());
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    const fetchUserPermissions = useCallback(async (profile: UserProfileData | null, currentUser: User | null): Promise<Set<string>> => {
        // Super-admin check on the auth user object directly.
        if (currentUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
            return new Set(['*']);
        }

        // Then, proceed with role-based permissions from the profile.
        if (!profile?.role) {
            return new Set<string>();
        }
        
        const userRoleIds = (Array.isArray(profile.role) ? profile.role : (profile.role ? [profile.role] : []))
            .filter((r): r is string => !!r)
            .map(r => r.toLowerCase());

        const normalizedUserRoleIds = userRoleIds.map(r => r === 'admistrador' ? 'admin' : r);

        if (normalizedUserRoleIds.length === 0) {
            return new Set<string>();
        }

        try {
            const { roles: allRolesFromDB } = await getRolesAndPermissions();
            const userRolesData = allRolesFromDB.filter(dbRole => normalizedUserRoleIds.includes(dbRole.id.toLowerCase()));

            const isSuperAdminByRole = userRolesData.some(role => role.permissions.includes('*'));
            if (isSuperAdminByRole) {
                return new Set(['*']);
            }

            const combinedPermissions = new Set<string>();
            userRolesData.forEach(role => {
                role.permissions.forEach(permission => {
                    combinedPermissions.add(permission);
                });
            });

            (profile.individualPermissions || []).forEach(permission => {
                combinedPermissions.add(permission);
            });

            return combinedPermissions;

        } catch (error) {
            console.error("Error calculating user permissions:", error);
            return new Set<string>();
        }
    }, []);

    useEffect(() => {
        if (!auth) {
            setLoading(false); // Stop loading if auth service isn't available
            return;
        }
        
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            try {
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
                                createdAt: (newProfileData.createdAt as Timestamp).toDate().toISOString(),
                            };
                        } catch (error) {
                             console.error("Failed to create user profile:", error);
                             profile = null;
                        }
                    }
                    
                    setUserProfile(profile);
                    const permissions = await fetchUserPermissions(profile, currentUser);
                    setUserPermissions(permissions);
                } else {
                    setUserProfile(null);
                    setUserPermissions(new Set());
                }
            } catch (error) {
                console.error("Error during auth state change processing:", error);
                setUserProfile(null);
                setUserPermissions(new Set());
            } finally {
                setLoading(false); // This is the crucial part.
            }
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
