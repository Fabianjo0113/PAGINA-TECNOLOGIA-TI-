"use client";

import { useState, useEffect } from 'react';
import { ProfileDialog } from '@/components/profile-dialog';
import { getUserProfile } from '@/lib/actions/users';
import type { UserProfileData } from '@/lib/schema';
import { Loader2 } from 'lucide-react';
import { useRouter, useParams, notFound } from 'next/navigation';
import { AppShell } from '@/components/app-shell';

export default function EditUserPage() {
    const router = useRouter();
    const params = useParams<{ id: string }>();
    const id = params.id;
    const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchUserProfile() {
            if (!id) {
                notFound();
                return;
            }
            const profile = await getUserProfile(id as string);
            if (!profile) {
                notFound();
            } else {
                setUserProfile(profile);
            }
            setLoading(false);
        }
        fetchUserProfile();
    }, [id]);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
            </div>
        );
    }
    
    if(!userProfile) return null;
    
    return (
      <AppShell>
        <div className="max-w-4xl mx-auto">
            <ProfileDialog user={userProfile} onClose={() => router.push('/admin/users')} />
        </div>
      </AppShell>
    );
}