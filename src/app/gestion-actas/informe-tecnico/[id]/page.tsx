
import { getInformeTecnico } from '@/app/actions';
import { notFound } from 'next/navigation';
import { InformeTecnicoView } from '@/components/informe-tecnico-view';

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

  return <InformeTecnicoView informe={serializableInforme} />;
}
