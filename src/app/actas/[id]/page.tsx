
import { getActa } from '@/app/actions';
import { notFound } from 'next/navigation';
import DynamicActaPreviewLoader from '@/components/dynamic-acta-preview-loader';
import type { ActaData } from '@/lib/schema';
import { Buffer } from 'buffer';

const imageToBase64 = async (url: string): Promise<string | null> => {
  if (!url) return null;
  // If it's already a data URL, just return it.
  if (url.startsWith('data:image')) {
    return url;
  }
  try {
    // Use a CORS proxy for external URLs to avoid tainted canvas issues.
    const fetchUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
    const response = await fetch(fetchUrl);
    if (!response.ok) {
      console.error(`Failed to fetch image from ${url}: ${response.statusText}`);
      return null;
    }
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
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
