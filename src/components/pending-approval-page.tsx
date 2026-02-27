
"use client";

import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { LogOut, UserCheck } from "lucide-react";
import Image from "next/image";
import { motion } from 'framer-motion';

export function PendingApprovalPage() {
    const { user, logout } = useAuth();

    return (
        <div 
            className="flex items-center justify-center min-h-screen w-full p-4 bg-gray-100 dark:bg-gray-900"
        >
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="relative z-10 w-full max-w-md"
            >
                <Card className="shadow-2xl">
                    <CardHeader className="text-center items-center">
                        <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-full mb-4">
                            <UserCheck className="h-10 w-10 text-green-600 dark:text-green-400" />
                        </div>
                        <CardTitle className="text-2xl">¡Bienvenido, {user?.displayName || 'nuevo usuario'}!</CardTitle>
                        <CardDescription>Tu cuenta ha sido creada exitosamente.</CardDescription>
                    </CardHeader>
                    <CardContent className="text-center text-muted-foreground text-sm space-y-4">
                        <p>
                            Actualmente, tu cuenta está pendiente de activación por parte de un administrador.
                        </p>
                        <p>
                            Se te asignarán los roles y permisos necesarios para acceder a las funcionalidades del portal. Recibirás una notificación una vez que el proceso esté completo.
                        </p>
                    </CardContent>
                    <CardFooter className="flex flex-col gap-4">
                        <p className="text-xs text-muted-foreground">Si crees que esto es un error, por favor contacta al administrador del sistema.</p>
                        <Button variant="outline" onClick={logout} className="w-full">
                            <LogOut className="mr-2 h-4 w-4"/>
                            Cerrar Sesión
                        </Button>
                    </CardFooter>
                </Card>
            </motion.div>
        </div>
    );
}
