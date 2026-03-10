"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader } from '@/components/loader';

export default function FinancieroDashboardRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/financiera/dashboard');
  }, [router]);

  return <Loader />;
}
