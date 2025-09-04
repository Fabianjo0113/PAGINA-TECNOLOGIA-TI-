
"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { ActaForm2 } from '@/components/acta-form-2';
import { type ActaData2 } from '@/lib/schema';
import { saveActa2, getInventarioEquipo } from '@/app/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useSearchParams } from 'next/navigation';
import { auth } from '@/lib/firebase';
import type { User } from 'firebase/auth';
import CreateActaLoading from '../crear-acta/loading';

function CreateActaPageContent2() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isLoading, setIsLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [initialData, setInitialData] = useState<Partial<ActaData2> | null>(null);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      setCurrentUser(user);
      setIsDataLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (data: ActaData2) => {
    setIsLoading(true);
    const result = await saveActa2(data);
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Acta Guardada",
        description: `El acta ha sido guardada con consecutivo: ${result.consecutivoPlaceholder || 'N/A'}`,
      });
      router.push(`/`); // Redirect to a different page if needed
    } else {
      toast({
        title: "Error al Guardar",
        description: result.error || "No se pudo guardar el acta.",
        variant: "destructive",
      });
      if (result.issues) { console.error("Validation Issues:", result.issues); }
      if (result.error) { console.error("Detailed error from saveActa2:", result.error); }
    }
  };

  if (isDataLoading) {
    return <CreateActaLoading />;
  }

  return (
    <ActaForm2
      onSubmit={handleSubmit} 
      isLoading={isLoading} 
      userNameForSignature={currentUser?.displayName || ''} 
      initialData={initialData || undefined}
    />
  );
}

export default function CreateActaPage2() {
  return (
    <Suspense fallback={<CreateActaLoading />}>
      <CreateActaPageContent2 />
    </Suspense>
  );
}
