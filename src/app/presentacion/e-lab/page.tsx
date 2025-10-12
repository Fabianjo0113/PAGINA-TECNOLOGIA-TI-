"use client";

import { useEffect, useState, useRef } from 'react';
import mermaid from 'mermaid';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Workflow, ShoppingCart, CheckCircle, Database, Search, AlertTriangle, Cloud, User, FileCog, Truck } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';

const flowchartDefinition = `
graph TD
    subgraph "Administración"
        A[Admin gestiona productos] --> B(Catálogo de productos);
    end

    subgraph "Usuario (Auxiliar TI)"
        C[Usuario navega la tienda] --> D{Selecciona productos};
        D --> E[Añade al carrito];
        E --> F[Procede al checkout];
        F --> G[Ingresa N° de caso Zonatic];
    end
    
    subgraph "Sistema"
        G --> H(Se crea el pedido);
        H --> I{Stock actualizado};
        I --> J[Pedido pendiente de aprobación];
    end
    
    subgraph "Aprobación y Despacho"
        K[Admin revisa el pedido] --> L{Aprueba y procesa};
        L --> M[Cambia estado a "Despachado"];
        M --> N(Se genera remisión automáticamente);
        N --> O((Fin del Proceso));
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

export default function ElabPresentationPage() {
    const [loadingDiagram, setLoadingDiagram] = useState(true);
    const diagramRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let isMounted = true;
        async function renderDiagram() {
          if (diagramRef.current) {
            try {
              if (diagramRef.current.getAttribute('data-mermaid-rendered')) {
                setLoadingDiagram(false);
                return;
              }
              const { svg } = await mermaid.render('elab-flowchart-svg', flowchartDefinition);
              if (isMounted && diagramRef.current) {
                diagramRef.current.innerHTML = svg;
                diagramRef.current.setAttribute('data-mermaid-rendered', 'true');
              }
            } catch (error) {
              console.error("Error rendering mermaid diagram:", error);
            } finally {
                if (isMounted) {
                    setLoadingDiagram(false);
                }
            }
          }
        }
        renderDiagram();
        return () => {
            isMounted = false;
            if(diagramRef.current) {
                diagramRef.current.innerHTML = '';
                diagramRef.current.removeAttribute('data-mermaid-rendered');
            }
        };
    }, []);

    return (
        <div className="w-full space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">Informe: Módulo Tienda Interna "e-lab"</h1>
                <Button asChild variant="outline">
                    <Link href="/presentacion">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver
                    </Link>
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><ShoppingCart className="text-primary"/><span>Justificación y Alcance</span></CardTitle>
                    <CardDescription>Este módulo digitaliza la solicitud de componentes, periféricos y equipos de TI, reemplazando las solicitudes informales por un sistema de comercio electrónico interno.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-muted-foreground">
                    <p>La solicitud de hardware a través de correos electrónicos o comunicación verbal generaba desorganización, falta de seguimiento y dificultades en el control de inventario. El módulo "e-lab" centraliza el catálogo de productos disponibles, estandariza el proceso de solicitud y automatiza la generación de remisiones, mejorando la eficiencia y la trazabilidad.</p>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Workflow className="text-primary"/><span>Flujo del Proceso</span></CardTitle>
                </CardHeader>
                <CardContent className="flex justify-center items-center p-6 bg-gray-50 rounded-b-lg">
                    {loadingDiagram ? (
                        <Skeleton className="h-[500px] w-full" />
                    ) : (
                        <div ref={diagramRef} className="w-full mermaid-container" />
                    )}
                </CardContent>
            </Card>

            <Card>
                 <CardHeader>
                    <CardTitle className="flex items-center gap-2"><FileCog className="text-primary"/><span>Componentes y Funcionalidades</span></CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                        <User className="h-5 w-5 text-primary mt-1"/>
                        <div>
                            <h4 className="font-semibold">Gestión de Productos</h4>
                            <p className="text-sm text-muted-foreground">Panel de administración para crear, editar, eliminar y gestionar el stock de los productos del catálogo.</p>
                        </div>
                    </div>
                     <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                        <ShoppingCart className="h-5 w-5 text-primary mt-1"/>
                        <div>
                            <h4 className="font-semibold">Carrito de Compras</h4>
                            <p className="text-sm text-muted-foreground">Interfaz de tienda virtual para que los usuarios naveguen, seleccionen productos y los añadan a un carrito.</p>
                        </div>
                    </div>
                     <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                        <Database className="h-5 w-5 text-primary mt-1"/>
                        <div>
                            <h4 className="font-semibold">Proceso de Checkout</h4>
                            <p className="text-sm text-muted-foreground">Formulario de pago donde el "método de pago" es un número de caso de Zonatic, vinculando la solicitud a un ticket de soporte.</p>
                        </div>
                    </div>
                     <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                        <Truck className="h-5 w-5 text-primary mt-1"/>
                        <div>
                            <h4 className="font-semibold">Generación de Remisiones</h4>
                            <p className="text-sm text-muted-foreground">Al marcar un pedido como "Despachado", el sistema crea automáticamente una guía de remisión con los detalles del pedido.</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Estado y Avance</CardTitle>
                        <CardDescription>Progreso: 95% Funcional</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Progress value={95} className="w-full" indicatorClassName="bg-green-500" />
                        <ul className="mt-4 space-y-2 text-sm">
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Gestión completa de productos (CRUD).</li>
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Catálogo de productos y vista de detalle.</li>
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Funcionalidad de carrito de compras.</li>
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Proceso de checkout y creación de pedidos.</li>
                            <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-green-500"/>Generación automática de remisiones al despachar.</li>
                        </ul>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Proyección Futura y Faltantes</CardTitle>
                        <CardDescription>Funcionalidades pendientes y mejoras a futuro.</CardDescription>
                    </CardHeader>
                     <CardContent className="space-y-4">
                         <div className="flex items-start gap-3">
                            <AlertTriangle className="h-5 w-5 text-yellow-500 mt-1 flex-shrink-0"/>
                            <div>
                                <h4 className="font-semibold">Faltantes Actuales</h4>
                                <ul className="list-disc pl-5 text-sm text-muted-foreground">
                                    <li>Notificaciones por correo sobre el estado del pedido.</li>
                                    <li>Roles de usuario para restringir quién puede comprar.</li>
                                </ul>
                            </div>
                        </div>
                         <div className="flex items-start gap-3">
                            <Cloud className="h-5 w-5 text-blue-500 mt-1 flex-shrink-0"/>
                            <div>
                                <h4 className="font-semibold">Proyección Futura</h4>
                                 <ul className="list-disc pl-5 text-sm text-muted-foreground">
                                    <li>Sistema de valoración y reseñas de productos.</li>
                                    <li>Alertas de bajo stock para administradores.</li>
                                    <li>Reportes de productos más solicitados y gastos por área.</li>
                                </ul>
                            </div>
                        </div>
                     </CardContent>
                </Card>
            </div>
        </div>
    );
}

    
