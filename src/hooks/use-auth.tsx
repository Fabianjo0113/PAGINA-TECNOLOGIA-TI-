
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useMemo, useCallback } from 'react';
import { onAuthStateChanged, signOut, type User, type Auth } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { getUserProfile, getRolesAndPermissions } from '@/lib/actions/users';
import type { UserProfileData, RoleData, Permission } from '@/lib/schema';
import { Loader } from '@/components/loader';

interface AuthContextType {
    user: User | null;
    userProfile: UserProfileData | null;
    loading: boolean;
    logout: () => void;
    userPermissions: Set<string>;
    auth: Auth;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);
    const [userLoading, setUserLoading] = useState(true);
    const [rolesLoading, setRolesLoading] = useState(true);
    const [allRoles, setAllRoles] = useState<RoleData[]>([]);

    useEffect(() => {
        const fetchRoles = async () => {
            setRolesLoading(true);
            const { roles } = await getRolesAndPermissions();
            setAllRoles(roles);
            setRolesLoading(false);
        };
        fetchRoles();
    }, []);
    
    const handleAuthStateChange = useCallback(async (user: User | null) => {
        if (user) {
            setUser(user);
            const profile = await getUserProfile(user.uid);
            setUserProfile(profile);
        } else {
            setUser(null);
            setUserProfile(null);
        }
        setUserLoading(false);
    }, []);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, handleAuthStateChange);
        return () => unsubscribe();
    }, [handleAuthStateChange]);

    const userPermissions = useMemo(() => {
        const permissions = new Set<string>();
        if (!userProfile || !allRoles.length) return permissions;

        const userRoles = Array.isArray(userProfile.role) ? userProfile.role : (userProfile.role ? [userProfile.role] : []);
        
        userRoles.forEach(roleId => {
            const roleData = allRoles.find(r => r.id === roleId);
            if (roleData) {
                roleData.permissions.forEach(p => permissions.add(p));
            }
        });

        (userProfile.individualPermissions || []).forEach(p => permissions.add(p));

        return permissions;
    }, [userProfile, allRoles]);

    const logout = async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error("Error signing out: ", error);
        }
    };
    
    const loading = userLoading || rolesLoading;

    if (loading) {
        return <Loader />;
    }

    return (
        <AuthContext.Provider value={{ user, userProfile, loading, logout, userPermissions, auth }}>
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
