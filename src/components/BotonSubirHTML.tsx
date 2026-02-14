"use client";

import { useState } from 'react';
import { useActa } from '@/store/actaStore';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

export function BotonSubirHTML() {
  const { data } = useActa();
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState<string | undefined>();

  async function subir() {
    setBusy(true);
    setUrl(undefined);
    try {
      const r = await fetch('/api/actas/for-tic07/html', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error || 'No se pudo subir el HTML');
      setUrl(j.url);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button onClick={subir} disabled={busy}>
        {busy ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Subiendo...
          </>
        ) : (
          'Generar y subir HTML'
        )}
      </Button>
      {url && (
        <Button asChild variant="secondary">
          <a href={url} target="_blank" rel="noreferrer">
            Ver/Descargar HTML
          </a>
        </Button>
      )}
    </div>
  );
}
