
"use client";

import { LogOut } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import Image from 'next/image';

export function PendingApprovalPage() {
    const { logout, user } = useAuth();

    return (
        <div className="flex items-center justify-center min-h-screen bg-muted/40 p-4">
            <Card className="w-full max-w-md text-center shadow-lg border-primary/20">
                <CardHeader className="p-8">
                    <div className="mx-auto bg-primary/10 rounded-full p-4 w-fit mb-4 border-2 border-primary/20">
                         <Image 
                            src="https://i.ibb.co/7ty1K4HP/Logo-Gerencia-de-TI-Cuadrado.png" 
                            alt="Logo Gerencia de TI" 
                            width={80} 
                            height={80} 
                        />
                    </div>
                    <CardTitle className="text-2xl font-bold text-primary">Cuenta Pendiente de Aprobación</CardTitle>
                    <CardDescription className="text-muted-foreground pt-1">
                        ¡Gracias por registrarte, {user?.displayName || 'usuario'}!
                    </CardDescription>
                </CardHeader>
                <CardContent className="px-8">
                    <p className="text-sm">
                        Tu cuenta ha sido creada, pero necesita ser activada por un administrador para que se te asignen los permisos correctos.
                        <br/><br/>
                        Recibirás una notificación por correo una vez que tu cuenta esté lista.
                    </p>
                </CardContent>
                <CardFooter className="p-8">
                    <Button variant="outline" onClick={logout} className="w-full">
                        <LogOut className="mr-2 h-4 w-4" />
                        Cerrar Sesión
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
