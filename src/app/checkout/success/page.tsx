"use client";

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { CheckCircle2, ShoppingBag, ClipboardList } from 'lucide-react';
import { AppShell } from '@/components/app-shell';

function SuccessContent() {
    const searchParams = useSearchParams();
    const orderId = searchParams.get('orderId');

    return (
        <div className="flex items-center justify-center min-h-[calc(100vh-200px)]">
            <Card className="w-full max-w-lg mx-auto">
                <CardHeader className="text-center">
                    <div className="mx-auto bg-green-100 rounded-full p-3 w-fit">
                        <CheckCircle2 className="h-10 w-10 text-green-600" />
                    </div>
                    <CardTitle className="mt-4 text-2xl">¡Gracias por tu compra!</CardTitle>
                    <CardDescription>
                        Tu pedido ha sido procesado exitosamente.
                    </CardDescription>
                </CardHeader>
                <CardContent className="text-center">
                    <p className="text-muted-foreground">Tu número de pedido es:</p>
                    <p className="text-lg font-bold my-2">{orderId || 'N/A'}</p>
                    <p className="text-sm text-muted-foreground mt-4">
                        Recibirás una confirmación por correo electrónico en breve.
                    </p>
                    <div className="mt-6 flex flex-col sm:flex-row justify-center gap-4">
                        <Button asChild>
                            <Link href="/elab">
                                <ShoppingBag className="mr-2 h-4 w-4" />
                                Seguir Comprando
                            </Link>
                        </Button>
                        <Button asChild variant="outline">
                            <Link href="/admin/elab/orders">
                                 <ClipboardList className="mr-2 h-4 w-4" />
                                Ver mis pedidos
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

export default function CheckoutSuccessPage() {
    return (
        <AppShell>
            <Suspense fallback={<div>Cargando...</div>}>
                <SuccessContent />
            </Suspense>
        </AppShell>
    )
}
