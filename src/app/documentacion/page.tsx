
"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowRight, PlusCircle, Loader2, BookOpen, Trash2, Edit, Calendar } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { getDocumentos, deleteDocumento } from '@/lib/actions/documentacion';
import { getUserProfile } from '@/lib/actions/users';
import type { DocumentoData } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { PageHeader } from '@/components/page-header';
import { defaultDocumentation } from '@/lib/default-documents';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { AppShell } from '@/components/app-shell';
import { Badge } from '@/components/ui/badge';

function DocumentacionPageComponent() {
  const [documentos, setDocumentos] = useState<(DocumentoData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const { toast } = useToast();

  const fetchDocumentos = async () => {
    setLoading(true);
    const data = await getDocumentos();
    setDocumentos(data);
    setLoading(false);
  };

  useEffect(() => {
    const checkAdmin = async () => {
        if (user) {
            const profile = await getUserProfile(user.uid);
            setIsAdmin(profile?.role?.includes('admin'));
        }
    };
    checkAdmin();
    fetchDocumentos();
  }, [user]);

  const handleDelete = async (id: string, title: string) => {
    if (defaultDocumentation.some(dp => dp.id === id)) {
        toast({ title: 'Acción no permitida', description: 'Los documentos por defecto no se pueden eliminar.', variant: 'destructive' });
        return;
    }
    if (confirm(`¿Estás seguro de que quieres eliminar el documento "${title}"?`)) {
      const result = await deleteDocumento(id);
      if (result.success) {
        toast({ title: 'Documento Eliminado', description: `"${title}" ha sido eliminado.` });
        fetchDocumentos();
      } else {
        toast({ title: 'Error', description: result.error, variant: 'destructive' });
      }
    }
  };

  return (
    <div className="w-full space-y-6">
      <PageHeader 
        title="Documentación Técnica"
        description="Encuentra manuales, guías de arquitectura y documentación relevante del proyecto."
      >
        {isAdmin && (
            <Button asChild>
                <Link href="/documentacion/crear">
                <PlusCircle className="mr-2 h-4 w-4" /> Crear Nuevo Documento
                </Link>
            </Button>
        )}
      </PageHeader>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {documentos.map((doc) => (
            <Card key={doc.id} className="flex flex-col">
              <CardHeader>
                <CardTitle>{doc.title}</CardTitle>
                <CardDescription className="h-10 line-clamp-2">{doc.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex-grow space-y-2">
                <div className="flex flex-wrap gap-2">
                    {(doc.tags || []).map(tag => <Badge key={tag} variant="secondary">{tag}</Badge>)}
                </div>
                 <p className="text-xs text-muted-foreground pt-2">
                    Publicado: {doc.createdAt ? format(new Date(doc.createdAt), 'dd MMM, yyyy', { locale: es }) : 'N/A'}
                </p>
              </CardContent>
              <CardFooter className="flex justify-end gap-2">
                <Button asChild variant="default">
                    <Link href={`/documentacion/${doc.slug}`}>
                        Leer Documento <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                </Button>
                {isAdmin && doc.id !== 'default-recommendations' && (
                  <Button variant="destructive" size="icon" onClick={() => handleDelete(doc.id, doc.title)}>
                      <Trash2 className="h-4 w-4"/>
                  </Button>
                )}
              </CardFooter>
            </Card>
          ))}
          {documentos.length === 0 && (
            <Card className="col-span-full text-center">
              <CardContent className="pt-10">
                <BookOpen className="mx-auto h-12 w-12 text-muted-foreground" />
                <h3 className="mt-4 text-lg font-semibold">No hay documentos</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Aún no se ha añadido documentación técnica.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

export default function DocumentacionPage() {
    return (
      <AppShell>
        <DocumentacionPageComponent />
      </AppShell>
    );
}
