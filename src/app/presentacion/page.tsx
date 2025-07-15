
"use client";

import { useEffect, useState } from 'react';
import mermaid from 'mermaid';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CheckCircle, Users, ClipboardList, Workflow, FileText, Bot, Youtube, HardDrive, Cpu } from 'lucide-react';

const flowchartDefinition = `
graph TD
    subgraph "Detección y Solicitud"
        A(Inicio de Mantenimiento) --> B{Origen de la solicitud};
        B -->|"Líder de Proceso"| C[Líder crea actividad programada];
        B -->|"Usuario"| D[Usuario reporta problema];
        C --> E(Se crea ticket en JSM);
        D --> E;
    end

    subgraph "Ejecución del Mantenimiento"
        E --> F[Auxiliar de TI recibe el ticket];
        F --> G[Busca equipo en inventario];
        G --> H[Inicia 'Acta de Mantenimiento' desde inventario];
        H --> I[Rellena checklist y observaciones];
        I --> J[Usuario y técnico firman el acta];
    end

    subgraph "Documentación y Cierre"
        J --> K[Guarda el acta en el sistema];
        K --> L{Genera PDF del acta};
        L --> M[Se adjunta PDF al ticket de JSM];
        M --> N(Cierre del caso);
    end
`;

mermaid.initialize({
  startOnLoad: false,
  theme: 'base',
  themeVariables: {
    background: '#ffffff',
    primaryColor: '#F8F9FA', 
    primaryTextColor: '#1C2B3A', 
    primaryBorderColor: '#DEE2E6', 
    lineColor: '#3B82F6', 
    textColor: '#030712', 
    fontSize: '14px',
    clusterBkg: '#FFFFFF', 
    clusterBorder: '#DEE2E6', 
  }
});


export default function PresentationPage() {
    const [svg, setSvg] = useState('');
    const [loadingDiagram, setLoadingDiagram] = useState(true);

    useEffect(() => {
        async function renderDiagram() {
          try {
            const { svg } = await mermaid.render('flowchart-svg-presentation', flowchartDefinition);
            setSvg(svg);
          } catch (error) {
            console.error("Error rendering mermaid diagram:", error);
          } finally {
            setLoadingDiagram(false);
          }
        }
        // Delay rendering to ensure the DOM is ready
        const timer = setTimeout(renderDiagram, 100);
        return () => clearTimeout(timer);
    }, []);

    return (
        <div className="w-full space-y-6">
            <header className="space-y-1">
                <h1 className="text-3xl font-bold tracking-tight">Presentación del Proyecto: Auxiliares de TI</h1>
                <p className="text-muted-foreground">Una visión general del sistema de gestión para los procesos de soporte técnico.</p>
            </header>

            <Tabs defaultValue="general">
                <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-6">
                    <TabsTrigger value="general">Descripción General</TabsTrigger>
                    <TabsTrigger value="acta">Acta de Mantenimiento</TabsTrigger>
                    <TabsTrigger value="inventario">Inventario</TabsTrigger>
                    <TabsTrigger value="flujo">Flujo del Proceso</TabsTrigger>
                    <TabsTrigger value="firebase-studio">Firebase Studio y la IA</TabsTrigger>
                    <TabsTrigger value="requisitos">Requisitos</TabsTrigger>
                </TabsList>
                
                {/* Tab 1: General Description */}
                <TabsContent value="general">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Users className="text-primary"/><span>Descripción del Proyecto</span></CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-base">
                            <p>El proyecto "Auxiliares de TI" es una solución digital diseñada para optimizar y estandarizar los procesos clave del departamento de soporte técnico de Mutual Ser. Su objetivo principal es centralizar la gestión de mantenimientos, el control de inventario y la generación de documentación oficial en una única plataforma accesible y fácil de usar.</p>
                            
                            <ul className="list-disc space-y-2 pl-5">
                                <li><span className="font-semibold">Centralización:</span> Unifica la información de actas, equipos y usuarios en una sola base de datos.</li>
                                <li><span className="font-semibold">Eficiencia:</span> Agiliza la creación de actas de mantenimiento y remisiones mediante formularios inteligentes y autocompletado.</li>
                                <li><span className="font-semibold">Control:</span> Ofrece un inventario de equipos actualizado y fácil de consultar, permitiendo un seguimiento preciso de los activos.</li>
                                <li><span className="font-semibold">Estandarización:</span> Asegura que toda la documentación generada (actas, remisiones) siga un formato oficial y consistente.</li>
                            </ul>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Tab 2: Maintenance Form */}
                <TabsContent value="acta">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><FileText className="text-primary"/><span>Formato de Acta de Mantenimiento</span></CardTitle>
                            <CardDescription>El formato digital estandariza la recolección de datos durante los mantenimientos preventivos.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <p>El formulario del acta de mantenimiento es el corazón del sistema. Permite al técnico registrar de manera sistemática toda la información relevante del proceso, desde los datos del equipo y del usuario hasta el checklist de tareas realizadas y las firmas de conformidad.</p>
                            
                            <div className="border-2 border-dashed rounded-lg p-4 bg-gray-50">
                                <h3 className="text-center font-semibold mb-4">Representación Visual del Formato</h3>
                                <div className="w-full bg-white p-4 rounded-lg shadow-lg border">
                                    {/* Header */}
                                    <div className="flex justify-between items-center pb-2 border-b">
                                        <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Logo" width={120} height={30} data-ai-hint="logo company" />
                                        <div className="text-right">
                                            <p className="font-bold text-lg">Checklist de Mantenimiento</p>
                                            <p className="text-sm text-red-600 font-bold">ACTA-00123</p>
                                        </div>
                                    </div>
                                    {/* User data */}
                                    <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                                        <div><span className="font-semibold">Usuario:</span> Juan Pérez</div>
                                        <div><span className="font-semibold">Cédula:</span> 123456789</div>
                                        <div><span className="font-semibold">Sede:</span> Oficina Principal</div>
                                        <div><span className="font-semibold">Cargo:</span> Analista</div>
                                    </div>
                                    {/* Equipment data */}
                                    <div className="mt-4">
                                        <h4 className="font-semibold border-b pb-1 mb-2">Datos del Equipo</h4>
                                        <p className="text-sm"><span className="font-semibold">Tipo:</span> PORTATIL, <span className="font-semibold">Serial:</span> ABC123XYZ</p>
                                    </div>
                                     {/* Checklist */}
                                    <div className="mt-4">
                                        <h4 className="font-semibold border-b pb-1 mb-2">Checklist de Tareas</h4>
                                        <div className="flex items-center gap-2 text-sm"><CheckCircle className="h-4 w-4 text-green-500"/> Limpieza de partes internas y externas.</div>
                                        <div className="flex items-center gap-2 text-sm"><CheckCircle className="h-4 w-4 text-green-500"/> Verificación de Antivirus.</div>
                                    </div>
                                     {/* Signatures */}
                                    <div className="mt-6 flex justify-between text-center text-sm">
                                        <div>
                                            <div className="w-40 h-16 bg-gray-200 rounded border-2 border-dashed flex items-center justify-center text-gray-400">Firma Usuario</div>
                                            <p className="mt-1 border-t pt-1">Firma Recibido</p>
                                        </div>
                                         <div>
                                            <div className="w-40 h-16 bg-gray-200 rounded border-2 border-dashed flex items-center justify-center text-gray-400">Firma Técnico</div>
                                            <p className="mt-1 border-t pt-1">Firma Entrega</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Tab 3: Inventory */}
                <TabsContent value="inventario">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><ClipboardList className="text-primary"/><span>Gestión de Inventario</span></CardTitle>
                            <CardDescription>Control total sobre los activos de TI de la organización.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                             <p>El módulo de inventario permite un registro detallado de todos los equipos y dispositivos. Los auxiliares pueden buscar, actualizar, y lo más importante, iniciar un proceso de mantenimiento directamente desde un registro de inventario, precargando automáticamente toda la información del equipo en el acta.</p>
                             
                             <div className="border-2 border-dashed rounded-lg p-4 bg-gray-50">
                                <h3 className="text-center font-semibold mb-4">Ejemplo de Tabla de Inventario</h3>
                                 <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Nombre Equipo</TableHead>
                                            <TableHead>No. Serie</TableHead>
                                            <TableHead>Responsable</TableHead>
                                            <TableHead>Ubicación</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        <TableRow><TableCell>DELL OPTIPLEX 7090</TableCell><TableCell>S1A2B3C</TableCell><TableCell>Ana García</TableCell><TableCell>Piso 3, Contabilidad</TableCell></TableRow>
                                        <TableRow><TableCell>HP PROBOOK 440 G8</TableCell><TableCell>X4Y5Z6A</TableCell><TableCell>Carlos Ruiz</TableCell><TableCell>Oficina Gerencia</TableCell></TableRow>
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Tab 4: Process Flow */}
                <TabsContent value="flujo">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Workflow className="text-primary"/><span>Flujo del Proceso de Mantenimiento</span></CardTitle>
                            <CardDescription>Paso a paso del ciclo de vida de un mantenimiento.</CardDescription>
                        </CardHeader>
                         <CardContent className="flex justify-center items-center p-6 bg-gray-50 rounded-b-lg">
                            {loadingDiagram ? (
                                <p>Cargando diagrama...</p>
                            ) : (
                                <div dangerouslySetInnerHTML={{ __html: svg }} className="w-full mermaid-container" />
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Tab 5: Firebase Studio & AI */}
                <TabsContent value="firebase-studio">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Bot className="text-primary"/><span>Firebase Studio y la IA de Google</span></CardTitle>
                            <CardDescription>Cómo la inteligencia artificial impulsa el desarrollo de esta aplicación.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6 text-base">
                            <div>
                                <h3 className="font-semibold text-lg mb-2">¿Qué es Firebase Studio?</h3>
                                <p>Firebase Studio es un entorno de desarrollo web que integra la potencia de la Inteligencia Artificial de Google para acelerar la creación de aplicaciones. Funciona como un socio de codificación, permitiendo a los desarrolladores construir y modificar aplicaciones complejas a través de una conversación en lenguaje natural.</p>
                            </div>
                            <div>
                                <h3 className="font-semibold text-lg mb-2">¿Cómo funciona la IA en este proyecto?</h3>
                                <ul className="list-disc space-y-3 pl-5">
                                    <li>
                                        <span className="font-semibold">Asistente de Codificación (¡Hola, soy yo!):</span> La interacción principal se realiza a través de este chat. Simplemente describes los cambios que deseas (ej. "Crea un formulario para registrar usuarios", "Cambia el color del botón principal a verde"), y yo genero y aplico el código necesario en segundo plano. Esto agiliza enormemente el desarrollo, especialmente para tareas comunes y la creación de interfaces.
                                    </li>
                                    <li>
                                        <span className="font-semibold">IA Integrada en la Aplicación (Genkit):</span> Además de ayudar a construir la aplicación, este proyecto utiliza <a href="https://firebase.google.com/docs/genkit" target="_blank" rel="noopener noreferrer" className="text-primary underline">Genkit</a>, el framework de IA de Google, para añadir funcionalidades inteligentes directamente en la aplicación. Un ejemplo en este proyecto es la herramienta <a href="/sign-ease" className="text-primary underline">SignEase</a>, que utiliza un modelo de IA para analizar la validez de una firma digital.
                                    </li>
                                </ul>
                            </div>
                            <div>
                                <h3 className="font-semibold text-lg mb-2">Videos de Demostración</h3>
                                <p className="text-muted-foreground mb-4">Aprende más sobre cómo funciona Firebase Studio con estos videos.</p>
                                <div className="space-y-3">
                                    <a href="https://youtu.be/SfxEa4h9TzU" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted transition-colors">
                                        <Youtube className="h-8 w-8 text-red-600"/>
                                        <div>
                                            <p className="font-medium">Introducción a Firebase Studio (Video en Inglés)</p>
                                            <p className="text-sm text-muted-foreground">Un vistazo general a las capacidades de Firebase Studio.</p>
                                        </div>
                                    </a>
                                     <a href="https://youtu.be/7_s948nkuCM" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted transition-colors">
                                        <Youtube className="h-8 w-8 text-red-600"/>
                                        <div>
                                            <p className="font-medium">Construyendo una App con Firebase y Gemini (Video en Inglés)</p>
                                            <p className="text-sm text-muted-foreground">Demostración de cómo construir una aplicación completa con la ayuda de la IA.</p>
                                        </div>
                                    </a>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Tab 6: Requirements and Storage */}
                <TabsContent value="requisitos">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><HardDrive className="text-primary"/><span>Requisitos y Almacenamiento</span></CardTitle>
                            <CardDescription>Información técnica sobre el almacenamiento y los requisitos mínimos de uso.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div>
                                <h3 className="font-semibold text-lg mb-2">Almacenamiento para Usuarios (Plan Gratuito de Firebase)</h3>
                                <p>Esta aplicación está construida sobre la infraestructura de Firebase y utiliza su generoso plan gratuito (Spark Plan) para el almacenamiento de datos. Los límites para los usuarios sin costo son los siguientes:</p>
                                <ul className="list-disc space-y-2 pl-5 mt-2">
                                    <li><strong>Firestore (Base de Datos):</strong> 1 GiB de almacenamiento total. Esto es suficiente para miles de actas y registros de inventario.</li>
                                    <li><strong>Firebase Storage (Almacenamiento de Archivos):</strong> 5 GiB de almacenamiento total. Aquí se guardan los archivos PDF generados y las imágenes de las firmas.</li>
                                    <li><strong>Tráfico de Red:</strong> El plan gratuito incluye 10 GiB de descargas por mes desde Firebase Storage.</li>
                                </ul>
                                <p className="text-sm text-muted-foreground mt-2">Estos límites son amplios para un uso normal y moderado. Si la aplicación crece y se acerca a estos límites, se puede actualizar a un plan de pago de Firebase para obtener más capacidad.</p>
                            </div>

                             <div>
                                <h3 className="font-semibold text-lg mb-2">Requisitos Mínimos del Sistema</h3>
                                <p>La aplicación es una plataforma web moderna, diseñada para ser accesible desde la mayoría de los dispositivos actuales. Los requisitos mínimos son:</p>
                                 <Table className="mt-2">
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-[150px]">Componente</TableHead>
                                            <TableHead>Requisito Mínimo</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        <TableRow>
                                            <TableCell className="font-medium">Navegador Web</TableCell>
                                            <TableCell>Una de las 2 últimas versiones de Google Chrome, Mozilla Firefox, Microsoft Edge o Safari.</TableCell>
                                        </TableRow>
                                         <TableRow>
                                            <TableCell className="font-medium">Sistema Operativo</TableCell>
                                            <TableCell>Cualquier sistema operativo capaz de ejecutar un navegador web moderno (Windows, macOS, Linux, Android, iOS).</TableCell>
                                        </TableRow>
                                         <TableRow>
                                            <TableCell className="font-medium">Conexión a Internet</TableCell>
                                            <TableCell>Se requiere una conexión a internet activa y estable para acceder a los datos y guardar cambios.</TableCell>
                                        </TableRow>
                                         <TableRow>
                                            <TableCell className="font-medium">Hardware</TableCell>
                                            <TableCell>Cualquier dispositivo (computador de escritorio, portátil, tablet o smartphone) con al menos 2GB de RAM y un procesador moderno.</TableCell>
                                        </TableRow>
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

            </Tabs>
        </div>
    );
}
