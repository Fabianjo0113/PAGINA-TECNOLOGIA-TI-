import { Loader } from '@/components/loader';

export default function Loading() {
  // Este componente se mostrará automáticamente como un fallback de UI
  // mientras el contenido de una nueva ruta se carga.
  return <Loader />;
}
