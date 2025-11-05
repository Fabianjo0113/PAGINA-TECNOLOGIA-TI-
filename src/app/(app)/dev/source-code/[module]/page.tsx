"use client";

import { useState, useEffect } from 'react';
import { useParams, notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PageHeader } from '@/components/page-header';
import { rootSource } from '@/lib/source/root-source';
import { appSource } from '@/lib/source/app-source';
import { componentsSource } from '@/lib/source/components-source';
import { libSource } from '@/lib/source/lib-source';
import { hooksSource } from '@/lib/source/hooks-source';
import { contextSource } from '@/lib/source/context-source';
import { firebaseSource } from '@/lib/source/firebase-source';
import { aiSource } from '@/lib/source/ai-source';
import { Loader2 } from 'lucide-react';

const moduleMap: Record<string, { data: { path: string; content: string }[], title: string, description: string }> = {
  root: { data: rootSource, title: "Archivos Principales", description: "Archivos de configuración y de nivel raíz del proyecto." },
  app: { data: appSource, title: "Módulo 'app'", description: "Contiene todas las rutas, páginas y layouts de la aplicación." },
  components: { data: componentsSource, title: "Módulo 'components'", description: "Componentes de React reutilizables, incluyendo UI de ShadCN." },
  lib: { data: libSource, title: "Módulo 'lib'", description: "Lógica de negocio, acciones de servidor, esquemas y utilidades." },
  hooks: { data: hooksSource, title: "Módulo 'hooks'", description: "Hooks de React personalizados para la lógica compartida." },
  context: { data: contextSource, title: "Módulo 'context'", description: "Providers de contexto para el manejo de estado global." },
  firebase: { data: firebaseSource, title: "Módulo 'firebase'", description: "Toda la configuración y los helpers para la integración con Firebase." },
  ai: { data: aiSource, title: "Módulo 'ai'", description: "Flujos de Genkit y configuración del modelo de IA." },
};

export default function SourceCodeModulePage() {
  const params = useParams();
  const moduleName = params.module as string;
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const moduleInfo = moduleMap[moduleName];

  useEffect(() => {
    if (moduleInfo) {
      setLoading(false);
    } else if (moduleName) {
      notFound();
    }
  }, [moduleInfo, moduleName]);
  
  if (loading) {
      return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>
  }

  if (!moduleInfo) {
    return null;
  }

  const { data: sourceCode, title, description } = moduleInfo;

  const filteredSourceCode = sourceCode.filter(file =>
      file.path.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
      <div className="w-full space-y-6">
          <PageHeader
              title={title}
              description={description}
          />
          <Card>
              <CardHeader>
                  <input
                      type="text"
                      placeholder="Buscar archivo por ruta..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full p-2 border rounded-md"
                  />
              </CardHeader>
              <CardContent>
                  <Accordion type="single" collapsible className="w-full">
                      {filteredSourceCode.map((file, index) => (
                          <AccordionItem value={`item-${index}`} key={index}>
                              <AccordionTrigger>{file.path}</AccordionTrigger>
                              <AccordionContent>
                                  <ScrollArea className="h-96 w-full rounded-md border bg-muted p-4">
                                      <pre className="text-sm">{file.content}</pre>
                                  </ScrollArea>
                              </AccordionContent>
                          </AccordionItem>
                      ))}
                  </Accordion>
              </CardContent>
          </Card>
      </div>
  );
}
