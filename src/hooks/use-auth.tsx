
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
        if (!profile) return new Set<string>();

        try {
            const { roles, permissions: allPermissions } = await getRolesAndPermissions();
            const userRoleIds = Array.isArray(profile.role) ? profile.role : (profile.role ? [profile.role] : []);
            
            const calculatedPermissions = new Set<string>();
            let hasSuperAdminRole = false;

            for (const roleId of userRoleIds) {
                const roleData = roles.find(r => r.id === roleId);
                if (roleData) {
                    if (roleData.permissions.includes('*')) {
                        hasSuperAdminRole = true;
                        break; // Stop processing roles if admin is found
                    }
                    roleData.permissions.forEach(p => calculatedPermissions.add(p));
                }
            }

            if (hasSuperAdminRole) {
                // If user has an admin role, grant all permissions
                return new Set(allPermissions.map(p => p.id));
            }

            // Add individual permissions
            (profile.individualPermissions || []).forEach(p => calculatedPermissions.add(p));
            
            return calculatedPermissions;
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
