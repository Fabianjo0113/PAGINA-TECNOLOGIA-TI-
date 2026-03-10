"use client";

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Loader } from '@/components/loader';

export default function UserViewPage() {
    const router = useRouter();
    const params = useParams<{ id: string }>();

    useEffect(() => {
        if (params.id) {
            router.replace(`/admin/users/${params.id}/edit`);
        } else {
            router.replace('/admin/users');
        }
    }, [params.id, router]);

    return <Loader />;
}
