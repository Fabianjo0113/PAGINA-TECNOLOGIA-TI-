
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Workflow, BookOpen, Database, ShoppingCart, Settings, CheckCircle, Component, FileText } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PageHeader } from "@/components/page-header";
import { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";
import { Skeleton } from "@/components/ui/skeleton";

const workflowDiagram = `
graph TD
    subgraph "Flujo del Técnico"
        A[Explorar Catálogo en /elab] --> B{Selecciona Producto};
        B --> C[Añadir al Carrito];
        C --> D[Ir a /cart];
        D --> E[Proceder a /checkout];
        E --> F[Completar Formulario de Envío y Nº Caso];
        F --> G[Confirmar Pedido];
    end

    subgraph "Proceso del Sistema (Backend)"
        G -- Llama a --> H(Server Action: saveOrder);
        H -- Valida stock --> I{Stock Suficiente?};
        I -- Sí --> J[Crea Documento 'Order'];
        J --> K[Reduce el stock del Producto];
        I -- No --> L[Retorna Error al Usuario];
    end

    subgraph "Flujo del Administrador"
        M[Admin revisa Pedido en /admin/elab/orders] --> N{Procesar Pedido};
        N --> O[Cambia Estado a "Despachado"];
        O -- Dispara --> P(Server Action: updateOrderStatus);
        P -- Crea Guía de Remisión --> Q[Redirige a /remisiones/[id]/edit];
    end
`;

export default function ElabPresentationPage() {
    const [loadingDiagram, setLoadingDiagram] = useState(true);
    const diagramRef = useRef<HTMLDivElement>(null);
    
    useEffect(() => {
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

        const renderDiagram = async () => {
            if (diagramRef.current) {
                try {
                    const { svg } = await mermaid.render('workflow-diagram-elab-svg', workflowDiagram);
                    diagramRef.current.innerHTML = svg;
                } catch (error) {
                    console.error("Error rendering mermaid diagram:", error);
                    if (diagramRef.current) diagramRef.current.innerHTML = '<p class="text-destructive">Error al cargar el diagrama.</p>';
                } finally {
                    setLoadingDiagram(false);
                }
            }
        };
        
        const timer = setTimeout(renderDiagram, 100);
        return () => clearTimeout(timer);
    }, []);

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Informe: Módulo de Tienda Interna 'e-lab'"
                description="Digitaliza la solicitud y despacho de componentes y periféricos de TI."
            />

            <Accordion type="multiple" defaultValue={['item-0', 'item-1']} className="w-full space-y-4">
                <AccordionItem value="item-0">
                    <AccordionTrigger className="text-xl font-semibold bg-muted px-4 rounded-lg">Justificación y Propósito</AccordionTrigger>
                    <AccordionContent className="pt-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><BookOpen className="text-primary"/><span>Propósito</span></CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p>El módulo "e-lab" actúa como una tienda interna de TI, diseñada para centralizar y formalizar el proceso de solicitud de repuestos, componentes y periféricos por parte del personal técnico. Su objetivo principal es optimizar el uso de los recursos de inventario, agilizar las reparaciones y mantenimientos, y proporcionar una trazabilidad completa sobre el consumo de stock.</p>
                            </CardContent>
                        </Card>
                    </AccordionContent>
                </AccordionItem>

                 <AccordionItem value="item-1">
                    <AccordionTrigger className="text-xl font-semibold bg-muted px-4 rounded-lg">Arquitectura y Componentes Clave</AccordionTrigger>
                    <AccordionContent className="pt-4 space-y-4">
                        <Card>
                            <CardHeader><CardTitle className="flex items-center gap-2"><Workflow className="text-primary"/><span>Diagrama de Flujo</span></CardTitle></CardHeader>
                            <CardContent className="flex justify-center items-center p-6 bg-gray-50 rounded-b-lg">
                                {loadingDiagram ? (
                                    <Skeleton className="h-[400px] w-full" />
                                ) : (
                                    <div ref={diagramRef} className="w-full mermaid-container" />
                                )}
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader><CardTitle className="flex items-center gap-2"><Component className="text-primary"/><span>Componentes Principales</span></CardTitle></CardHeader>
                            <CardContent className="space-y-2">
                                <p><strong>- Catálogo de Productos (`/elab`):</strong> Página principal que muestra todos los productos disponibles, con filtros y búsqueda.</p>
                                <p><strong>- Detalle de Producto (`/elab/[id]`):</strong> Vista individual de un producto, con descripción completa, imágenes y botón para añadir al carrito.</p>
                                <p><strong>- Carrito de Compras (`/cart`):</strong> Permite al usuario revisar su pedido, ajustar cantidades y proceder al pago.</p>
                                <p><strong>- Checkout (`/checkout`):</strong> Formulario para que el usuario ingrese la información de envío y el número de caso de Zonatic asociado.</p>
                                <p><strong>- Contexto del Carrito (`/context/cart-context.tsx`):</strong> Gestiona el estado del carrito de compras (productos, cantidades, total) de forma global en la aplicación, utilizando el `localStorage` del navegador para persistir la información.</p>
                                <p><strong>- Acciones de Servidor (`/lib/actions/elab-*.ts`):</strong> Contienen la lógica de negocio para interactuar con la base de datos (obtener productos, guardar pedidos, actualizar stock, etc.).</p>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader><CardTitle className="flex items-center gap-2"><Database className="text-primary"/><span>Modelo de Datos</span></CardTitle></CardHeader>
                            <CardContent className="space-y-2">
                               <p><strong>- Colección `products`:</strong> Almacena cada producto del catálogo con su nombre, descripción, precio, stock, categoría, imágenes, etc.</p>
                               <p><strong>- Colección `orders`:</strong> Guarda cada pedido realizado, vinculando al usuario, los productos solicitados (con precio y cantidad al momento de la compra), la dirección de envío, y el estado actual del pedido (`pending`, `processing`, `shipped`, etc.).</p>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader><CardTitle className="flex items-center gap-2"><Settings className="text-primary"/><span>Flujo Administrativo</span></CardTitle></CardHeader>
                            <CardContent className="space-y-2">
                               <p><strong>1. Revisión de Pedidos:</strong> Un administrador o gestor de inventario accede a `/admin/elab/orders` para ver los pedidos pendientes.</p>
                               <p><strong>2. Procesamiento:</strong> Al cambiar el estado a "Despachado", el sistema crea automáticamente una <strong>Guía de Remisión</strong> para formalizar el envío físico de los productos.</p>
                               <p><strong>3. Trazabilidad:</strong> La remisión generada queda vinculada al pedido, permitiendo un seguimiento completo desde la solicitud hasta la entrega.</p>
                            </CardContent>
                        </Card>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </div>
    );
}
