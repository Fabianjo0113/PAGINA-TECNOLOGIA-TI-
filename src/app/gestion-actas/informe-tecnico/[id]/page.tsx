
import { getInformeTecnico } from '@/lib/actions';
import { notFound } from 'next/navigation';
import DynamicInformeTecnicoLoader from '@/components/dynamic-informe-tecnico-loader';
import type { InformeTecnicoData } from '@/lib/schema';


interface InformeTecnicoPageProps {
  params: {
    id: string;
  };
}

export default async function InformeTecnicoPage({ params }: InformeTecnicoPageProps) {
  const informe = await getInformeTecnico(params.id);

  if (!informe) {
    notFound();
  }
  
  const serializableInforme = {
      ...informe,
      fechaInforme: informe.fechaInforme ? new Date(informe.fechaInforme).toISOString() : undefined,
      fechaEntregaEquipo: informe.fechaEntregaEquipo ? new Date(informe.fechaEntregaEquipo).toISOString() : undefined,
      fechaHoraEvento: informe.fechaHoraEvento ? new Date(informe.fechaHoraEvento).toISOString() : undefined,
      fechaCreacion: informe.fechaCreacion ? new Date(informe.fechaCreacion).toISOString() : undefined,
  };

  return <DynamicInformeTecnicoLoader informe={serializableInforme as InformeTecnicoData} />;
}
