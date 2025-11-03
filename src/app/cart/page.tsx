
"use client";

import CartPageComponent from '@/components/cart-page';
import { useAuth } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';

export default function CartPage() {
    const { userProfile, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && userProfile) {
            const canAccess = userProfile.role === 'admin' || userProfile.role === 'tecnico' || userProfile.role === 'gestor_inventario';
            if (!canAccess) {
                router.replace('/elab');
            }
        }
    }, [userProfile, loading, router]);

    if (loading) {
        return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }
    
    const canAccess = userProfile?.role === 'admin' || userProfile?.role === 'tecnico' || userProfile?.role === 'gestor_inventario';

    if(!canAccess) {
         return <div className="flex h-64 items-center justify-center"><p>Redirigiendo...</p></div>;
    }

    return <CartPageComponent />;
}
