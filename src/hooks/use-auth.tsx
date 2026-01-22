
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { useFirebase } from '@/firebase/provider';
import { useRouter } from 'next/navigation';
import { getUserProfile, getRolesAndPermissions } from '@/lib/actions/users';
import type { UserProfileData, RoleData, Permission } from '@/lib/schema';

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

    const fetchUserPermissions = useCallback(async (profile: UserProfileData | null, loggedInUser: User | null) => {
        // Super-admin check by email as a primary failsafe
        if (loggedInUser?.email === ADMIN_EMAIL) {
            return new Set(['*']);
        }
        
        if (!profile) return new Set<string>();

        const userRole = profile.role;
        const rolesToCheck = Array.isArray(userRole) ? userRole : (userRole ? [userRole] : []);

        // Explicitly check for the 'admin' role, which grants all permissions.
        if (rolesToCheck.includes('admin')) {
            return new Set(['*']);
        }

        try {
            const { roles } = await getRolesAndPermissions();
            const calculatedPermissions = new Set<string>();
            
            rolesToCheck.forEach(roleId => {
                const roleData = roles.find(r => r.id === roleId);
                if (roleData) {
                    roleData.permissions.forEach(permission => calculatedPermissions.add(permission));
                }
            });
            
            // Add individual permissions if they exist
            (profile.individualPermissions || []).forEach(p => calculatedPermissions.add(p));

            return calculatedPermissions;
        } catch (error) {
            console.error("Error fetching role permissions:", error);
            return new Set<string>(); // Return empty set on error
        }
    }, []);

    useEffect(() => {
        if (!auth) return;
        
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            setLoading(true);
            setUser(currentUser);

            if (currentUser) {
                const profile = await getUserProfile(currentUser.uid);
                setUserProfile(profile);
                const permissions = await fetchUserPermissions(profile, currentUser);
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
