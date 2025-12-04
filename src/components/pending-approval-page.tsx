"use client";

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { LogOut, UserCheck } from "lucide-react";
import Image from "next/image";

export function PendingApprovalPage() {
    const { user, logout } = useAuth();

    return (
        <div className="relative flex items-center justify-center h-full w-full overflow-hidden">
            {/* Background elements */}
            <div className="absolute inset-0 bg-[#050510] z-0" />
            <div className="absolute inset-[-200%] w-[400%] h-[400%] bg-[radial-gradient(circle_500px_at_50%_50%,rgba(14,239,255,0.1),transparent_40%),radial-gradient(circle_300px_at_20%_30%,rgba(14,239,255,0.1),transparent_30%),radial-gradient(circle_400px_at_80%_70%,rgba(14,239,255,0.1),transparent_35%)] animate-[spin_20s_linear_infinite]" />
            <canvas id="particles" className="absolute top-0 left-0 w-full h-full z-0" />

            {/* Content */}
            <Card className="w-full max-w-md text-center bg-card/10 backdrop-blur-xl border-white/20 text-white z-10 animate-fade-in-up">
                 <CardHeader>
                    <div className="mx-auto mb-4">
                        <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Logo Mutual SER" width={100} height={100} />
                    </div>
                    <CardTitle className="text-2xl font-bold text-white">¡Bienvenido, {user?.displayName || 'Usuario'}!</CardTitle>
                    <CardDescription className="text-gray-300">
                        Tu cuenta ha sido creada exitosamente.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div className="p-4 bg-black/20 border border-white/10 rounded-lg">
                        <p className="text-gray-300">
                            Un administrador necesita configurar tu perfil y asignarte los permisos correspondientes para que puedas acceder al portal.
                        </p>
                        <p className="font-semibold text-[#0ef] mt-2">Por favor, contacta al área de TI para completar este proceso.</p>
                    </div>
                     <Button variant="outline" onClick={logout} className="w-full bg-transparent border-[#0ef] text-[#0ef] hover:bg-[#0ef] hover:text-black transition-colors">
                        <LogOut className="mr-2 h-4 w-4"/>
                        Cerrar Sesión
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
