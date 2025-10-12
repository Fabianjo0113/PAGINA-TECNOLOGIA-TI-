"use client";

import { getActas } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { PlusCircle } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect, useCallback, useMemo } from 'react';
import type { ActaData } from '@/lib/schema';
import { ActasList } from '@/components/actas-list'; // Import the new client component
import ActasListLoading from './loading';

export default function ActasListPage() {
  const [allActas, setAllActas] = useState<(ActaData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAllActas = useCallback(async () => {
    setLoading(true);
    const actas = await getActas();
    setAllActas(actas);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAllActas();
  }, [fetchAllActas]);

  return (
    <div className="w-full space-y-6">
       <header
        className="relative w-full h-52 bg-primary/10 rounded-lg overflow-hidden flex flex-col justify-center items-center text-primary-foreground"
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent z-0" />
        <div className="relative z-10 text-center">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
               Listado de Actas y Programación
            </h1>
        </div>
        <div className="absolute bottom-4 right-4 z-10">
            <Button asChild>
              <Link href="/crear-acta">
                <PlusCircle className="mr-2 h-4 w-4" /> Nueva Acta
              </Link>
            </Button>
        </div>
      </header>
      
      {loading ? (
        <ActasListLoading />
      ) : (
        <ActasList actas={allActas} />
      )}
    </div>
  );
}
