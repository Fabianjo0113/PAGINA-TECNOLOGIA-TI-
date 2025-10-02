
"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// This page is now a simple redirect to the new central search portal.
export default function MantenimientoPage() {
    const router = useRouter();

    useEffect(() => {
        router.replace('/actas-entrega-retiro');
    }, [router]);

    return (
        <div className="flex justify-center items-center h-screen">
            <p>Redirigiendo al portal de mantenimiento...</p>
        </div>
    );
}
