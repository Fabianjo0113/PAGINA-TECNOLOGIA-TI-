
import { getActa } from '@/app/actions';
import { notFound } from 'next/navigation';
import DynamicActaPreviewLoader from '@/components/dynamic-acta-preview-loader';
import type { ActaData } from '@/lib/schema';
import { Buffer } from 'buffer';

const imageToBase64 = async (url: string) => {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.statusText}`);
    }
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const contentType = response.headers.get('content-type') || 'image/png';
    return `data:${contentType};base64,${buffer.toString('base64')}`;
  } catch (error) {
    console.error(`Error converting image to base64:`, error);
    return null;
  }
};


interface ActaPreviewPageProps {
  params: {
    id: string;
  };
}

export default async function ActaPreviewPage({ params }: ActaPreviewPageProps) {
  const acta = await getActa(params.id);

  if (!acta) {
    notFound();
  }
  
  const firmaRecibiFirmaBase64 = acta.firmaRecibiFirma ? await imageToBase64(acta.firmaRecibiFirma) : null;
  const firmaEntregaFirmaBase64 = acta.firmaEntregaFirma ? await imageToBase64(acta.firmaEntregaFirma) : null;

  const serializableActa = {
    ...acta,
    fechaCreacion: acta.fechaCreacion ? new Date(acta.fechaCreacion).toISOString() : undefined,
    fechaMantenimiento: acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento).toISOString() : undefined,
    firmaRecibiFirma: firmaRecibiFirmaBase64,
    firmaEntregaFirma: firmaEntregaFirmaBase64,
  };

  return (
    <DynamicActaPreviewLoader acta={serializableActa as ActaData & { id: string }} />
  );
}
