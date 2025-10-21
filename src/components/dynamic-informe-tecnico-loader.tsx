
"use client";

import dynamic from 'next/dynamic';
import type { InformeTecnicoData } from '@/lib/schema';
import InformeTecnicoLoading from '@/app/gestion-actas/informe-tecnico/loading';

const InformeTecnicoViewDynamic = dynamic(() =>
  import('@/components/informe-tecnico-view').then((mod) => mod.InformeTecnicoView),
  {
    ssr: false,
    loading: () => <InformeTecnicoLoading />,
  }
);

interface DynamicInformeTecnicoLoaderProps {
  informe: InformeTecnicoData;
}

export default function DynamicInformeTecnicoLoader({ informe }: DynamicInformeTecnicoLoaderProps) {
  return <InformeTecnicoViewDynamic informe={informe} />;
}
