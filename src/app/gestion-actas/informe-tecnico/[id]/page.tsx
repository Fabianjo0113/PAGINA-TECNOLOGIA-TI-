import { getInformeTecnico } from '@/lib/actions/informes-tecnicos';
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
  
  // Directly pass the serializable data to the dynamic loader
  // The client component will handle date string conversion
  return <DynamicInformeTecnicoLoader informe={informe as InformeTecnicoData} />;
}
