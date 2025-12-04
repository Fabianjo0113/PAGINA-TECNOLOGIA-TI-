"use client";

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { LogOut, UserCheck } from "lucide-react";
import Image from "next/image";
import { motion } from 'framer-motion';

export function PendingApprovalPage() {
    const { user, logout } = useAuth();

    return (
        <div 
            className="flex items-center justify-center h-screen w-full p-4 bg-cover bg-center"
            style={{backgroundImage: "url('https://i.ibb.co/tM18ZMdJ/FONDO-DE-SOPORTE-TECNICO.png')"}}
        >
            <div className="absolute inset-0 bg-blue-900/50 backdrop-blur-sm" />
            
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
            >
                <Card className="w-full max-w-md text-center bg-card/10 backdrop-blur-xl border-white/10 text-white z-10 shadow-2xl rounded-2xl">
                     <CardHeader>
                        <motion.div 
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ delay: 0.2, duration: 0.5 }}
                            className="mx-auto mb-4"
                        >
                            <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Logo Mutual SER" width={100} height={100} />
                        </motion.div>
                        <CardTitle className="text-2xl font-bold text-white">¡Bienvenido al Portal de Soporte TI!</CardTitle>
                        <CardDescription className="text-gray-300">
                           Tu cuenta ha sido creada. Estamos preparando tu acceso.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                         <div className="p-4 bg-black/20 border border-white/10 rounded-lg text-sm">
                            <p className="text-gray-300">
                                Has ingresado al ecosistema de gestión y soporte de Mutual SER. Un administrador está configurando tu perfil para asignarte los permisos y herramientas que necesitas.
                            </p>
                            <p className="font-semibold text-[#0ef] mt-3">Pronto tendrás acceso a un portal diseñado para optimizar tu trabajo diario. Por favor, contacta al área de TI para finalizar la activación.</p>
                        </div>
                         <Button variant="outline" onClick={logout} className="w-full bg-transparent border-cyan-400 text-cyan-400 hover:bg-cyan-400 hover:text-black transition-colors duration-300">
                            <LogOut className="mr-2 h-4 w-4"/>
                            Cerrar Sesión
                        </Button>
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    );
}
