
import { NextResponse, type NextRequest } from 'next/server';
import { generateActaPdfAsBuffer } from '@/lib/pdfGenerator';
import { getActa } from '@/app/actions';

export async function GET(
  request: NextRequest,
  { params }: { params: { actaId: string } }
) {
  const { actaId } = params;

  if (!actaId) {
    return NextResponse.json({ error: 'Acta ID es requerido' }, { status: 400 });
  }

  try {
    const acta = await getActa(actaId);
    if (!acta) {
      return NextResponse.json({ error: `Acta con ID ${actaId} no encontrada` }, { status: 404 });
    }
    
    // Determine appUrl (important for Puppeteer to know where to navigate)
    const host = request.headers.get('host');
    const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || `${protocol}://${host || `localhost:${request.nextUrl.port || 9002}`}`;


    const pdfBuffer = await generateActaPdfAsBuffer({ actaId, appUrl });

    const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : actaId;
    const filename = `acta-${safeConsecutivo}.pdf`;

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error(`API Error al generar PDF para acta ${actaId}:`, error);
    const errorMessage = error instanceof Error ? error.message : 'Error desconocido en el servidor';
    return NextResponse.json({ error: 'Error al generar el PDF', details: errorMessage }, { status: 500 });
  }
}
