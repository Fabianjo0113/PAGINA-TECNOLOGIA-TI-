
import { getActa } from '@/app/actions';
import ActaPreviewClient from '@/components/acta-preview-client';
import { notFound } from 'next/navigation';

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
  
  return (
    <ActaPreviewClient acta={acta} />
  );
}
