
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo, useCallback } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getUserProfile, getRolesAndPermissions, ensureUserProfileExists } from '@/lib/actions/users';
import type { UserProfileData, RoleData, Permission } from '@/lib/schema';
import { Loader } from '@/components/loader';
import { defaultRoles } from '@/lib/data';

const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';

// Define a serializable, plain object for the user state
interface SimpleUser {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
}

interface AuthContextType {
    user: SimpleUser | null; // Use the simple, serializable user type
    userProfile: UserProfileData | null;
    loading: boolean;
    logout: () => void;
    userPermissions: string[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<SimpleUser | null>(null); // State holds the simple user object
    const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);
    const [userLoading, setUserLoading] = useState(true);
    const [rolesLoading, setRolesLoading] = useState(true);
    const [allRoles, setAllRoles] = useState<RoleData[]>([]);

    // Fetch roles just once on mount
    useEffect(() => {
        const fetchRoles = async () => {
            setRolesLoading(true);
            try {
                const { roles } = await getRolesAndPermissions();
                setAllRoles(roles);
            } catch (error) {
                console.error("Failed to fetch roles, using defaults:", error);
                setAllRoles(defaultRoles);
            } finally {
                setRolesLoading(false);
            }
        };
        fetchRoles();
    }, []);
    
    // Listen for auth state changes
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: User | null) => { // The listener receives the full Firebase User
            setUserLoading(true);
            try {
                if (firebaseUser) {
                    // Create a plain, serializable object from the Firebase User
                    const simpleUser: SimpleUser = {
                        uid: firebaseUser.uid,
                        email: firebaseUser.email,
                        displayName: firebaseUser.displayName,
                        photoURL: firebaseUser.photoURL,
                    };
                    setUser(simpleUser); // Store the simple object in state

                    await ensureUserProfileExists(simpleUser);
                    const profile = await getUserProfile(firebaseUser.uid);
                    setUserProfile(profile);
                } else {
                    setUser(null);
                    setUserProfile(null);
                }
            } catch (error) {
                 console.error("Error during auth state change:", error);
                 setUser(null);
                 setUserProfile(null);
            } finally {
                setUserLoading(false);
            }
        });
        return () => unsubscribe();
    }, []);

    const userPermissions = useMemo(() => {
        const permissions = new Set<string>();

        // Super Admin check: If email matches, grant all permissions immediately.
        if (user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
            permissions.add('*');
            return Array.from(permissions);
        }
        
        if (!userProfile || !allRoles.length) return [];

        const userRoles = Array.isArray(userProfile.role) ? userProfile.role : (userProfile.role ? [userProfile.role] : []);
        
        userRoles.forEach(roleId => {
            const roleData = allRoles.find(r => r.id === roleId);
            if (roleData) {
                if (roleData.permissions.includes('*')) {
                    permissions.add('*');
                } else {
                    roleData.permissions.forEach(p => permissions.add(p));
                }
            }
        });

        (userProfile.individualPermissions || []).forEach(p => permissions.add(p));

        return Array.from(permissions);
    }, [user, userProfile, allRoles]);

    const logout = useCallback(async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error("Error signing out: ", error);
        }
    }, []);
    
    const loading = userLoading || rolesLoading;
    
    const value = useMemo(() => ({
        user,
        userProfile,
        loading,
        logout,
        userPermissions
    }), [user, userProfile, loading, logout, userPermissions]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
