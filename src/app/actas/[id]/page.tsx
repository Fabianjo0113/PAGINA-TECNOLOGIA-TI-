
import { getActa } from '@/app/actions';
import { ActaForm } from '@/components/acta-form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button }  from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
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
  
  const initialDataWithDateConversion = {
    ...acta,
    // Ensure dates are plain strings if your schema expects strings for day/month/year
    // and form components are simple inputs.
    // If using date pickers, adjust accordingly.
    // For now, assuming ActaData fields like dia, mes, ano are strings.
  };


  return (
    <div>
      <div className="container mx-auto py-6 px-4">
         <Button variant="outline" asChild className="mb-6">
          <Link href="/actas">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Listado
          </Link>
        </Button>
      </div>
      {/* Removed onSubmit prop for readOnly form */}
      <ActaForm initialData={initialDataWithDateConversion} readOnly={true} />
    </div>
  );
}

    