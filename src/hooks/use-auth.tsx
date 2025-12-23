"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { useFirebase } from '@/firebase/provider';
import { useRouter } from 'next/navigation';
import { getUserProfile, getRolesAndPermissions } from '@/lib/actions/users';
import type { UserProfileData, RoleData } from '@/lib/schema';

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

    const fetchUserPermissions = useCallback(async (profile: UserProfileData | null) => {
        if (!profile || !profile.role) {
            return new Set<string>();
        }

        try {
            const { roles } = await getRolesAndPermissions();
            const userRoles = Array.isArray(profile.role) ? profile.role : [profile.role];

            if (userRoles.includes('admin')) {
                const allPermissions = (await getRolesAndPermissions()).permissions.map(p => p.id);
                return new Set(allPermissions);
            }
            
            const rolePermissions = new Set<string>();
            userRoles.forEach(roleId => {
                const roleData = roles.find(r => r.id === roleId);
                if (roleData) {
                    roleData.permissions.forEach(p => rolePermissions.add(p));
                }
            });

            const individualPermissions = new Set(profile.individualPermissions || []);
            
            const combinedPermissions = new Set([...rolePermissions, ...individualPermissions]);

            return combinedPermissions;
        } catch (error) {
            console.error("Error fetching role permissions:", error);
            return new Set<string>(); // Return empty set on error
        }
    }, []);

    const fetchUserProfile = useCallback(async (currentUser: User) => {
        const profile = await getUserProfile(currentUser.uid);
        setUserProfile(profile);
        const permissions = await fetchUserPermissions(profile);
        setUserPermissions(permissions);
    }, [fetchUserPermissions]);


    useEffect(() => {
        if (!auth) return;
        
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            setLoading(true);
            setUser(currentUser);
            if (currentUser) {
                await fetchUserProfile(currentUser);
            } else {
                setUserProfile(null);
                setUserPermissions(new Set());
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, [auth, fetchUserProfile]);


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
