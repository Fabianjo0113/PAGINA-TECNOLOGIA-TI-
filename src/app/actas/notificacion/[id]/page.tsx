import { getActa } from '@/lib/actions/actas';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface NotificacionPageProps {
  params: {
    id: string;
  };
}

export default async function NotificacionPage({ params }: NotificacionPageProps) {
  const acta = await getActa(params.id);

  if (!acta) {
    notFound();
  }
  
  const mainEquipo = acta.equipos && acta.equipos.length > 0 ? acta.equipos[0] : null;

  return (
    <div style={{ fontFamily: 'Arial, sans-serif', maxWidth: '800px', margin: 'auto', border: '1px solid #e2e8f0', backgroundColor: '#ffffff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', borderBottom: '3px solid #0052cc' }}>
            <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutualser" width={140} height={50} style={{ objectFit: 'contain' }} />
            <Image src="https://i.ibb.co/vCGfnpGW/Recurso-7.png" alt="Gerencia de TI" width={55} height={55} style={{ objectFit: 'contain' }}/>
        </div>

        <div style={{ padding: '30px', color: '#333' }}>
            <h2 style={{ color: '#0052cc', fontSize: '24px' }}>Confirmación de Soporte Técnico</h2>
            <p>Estimado(a) <strong>{acta.nombreUsuario || 'Usuario'}</strong>,</p>
            <p>Le informamos que el día <strong>{acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento as string), 'dd \\'de\\' MMMM \\'de\\' yyyy', { locale: es }) : 'recientemente'}</strong> se realizó el mantenimiento preventivo bajo el formato <strong>{acta.consecutivo}</strong> en la sede <strong>{acta.sede}</strong>.</p>
            
            <div style={{ backgroundColor: '#f8fafc', padding: '15px', borderRadius: '8px', margin: '20px 0', border: '1px solid #e2e8f0' }}>
                <p style={{ margin: 0 }}><strong>Equipo intervenido:</strong> {mainEquipo?.modelo || 'N/A'} - S/N: {mainEquipo?.serial || 'N/A'}</p>
                <p style={{ margin: 0 }}><strong>Estado final:</strong> Operativo ✅</p>
            </div>

            <p>Este correo es una notificación del servicio realizado. El acta de mantenimiento se encuentra archivada en nuestros sistemas para futuras referencias.</p>
        </div>

        <div style={{ backgroundColor: '#0f172a', color: '#ffffff', padding: '20px', textAlign: 'center', fontSize: '12px' }}>
            Gerencia de la Información | Mutualser EPS<br/>
            © {new Date().getFullYear()} Todos los derechos reservados.
        </div>
    </div>
  );
}
