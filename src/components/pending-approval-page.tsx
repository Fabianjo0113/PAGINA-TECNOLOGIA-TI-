
"use client";

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { Loader2, UserCheck } from "lucide-react";

export function PendingApprovalPage() {
    const { user, logout } = useAuth();

    return (
        <div className="flex items-center justify-center h-full">
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <div className="mx-auto bg-blue-100 rounded-full p-4 w-fit">
                        <UserCheck className="h-10 w-10 text-blue-600" />
                    </div>
                    <CardTitle className="mt-4 text-2xl">¡Bienvenido, {user?.displayName || 'Usuario'}!</CardTitle>
                    <CardDescription>
                        Tu cuenta ha sido creada exitosamente.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-muted-foreground">
                        Un administrador necesita configurar tu perfil y asignarte los permisos correspondientes para que puedas acceder al portal.
                    </p>
                    <p className="font-semibold">Por favor, contacta al área de TI para completar este proceso.</p>
                     <Button variant="outline" onClick={logout}>Cerrar Sesión</Button>
                </CardContent>
            </Card>
        </div>
    );
}
