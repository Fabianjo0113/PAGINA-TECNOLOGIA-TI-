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
            className="flex items-center justify-center h-screen w-full p-4 sm:p-8 md:p-12 lg:p-24 bg-cover bg-center"
            style={{backgroundImage: "url('https://i.ibb.co/tM18ZMdJ/FONDO-DE-SOPORTE-TECNICO.png')"}}
        >
            <div className="absolute inset-0 bg-blue-900/50 backdrop-blur-sm" />
            
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="relative z-10 w-full max-w-4xl text-white"
            >
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold !leading-tight text-shadow-lg">
                    ¡Bienvenido al Portal de Soporte y Operaciones TI!
                </h1>
                <p className="mt-4 text-lg md:text-xl text-gray-200 max-w-2xl">
                    Has ingresado a una plataforma pensada para transformar la forma en que gestionas tus operaciones. Aquí encontrarás soluciones innovadoras para optimizar tiempos y mejorar la experiencia del servicio.
                </p>
                <p className="mt-6 font-semibold text-cyan-300 text-lg">
                    Estamos preparando tu acceso. ¡Muy pronto podrás explorar todas las funcionalidades!
                </p>
                
                 <Button variant="outline" onClick={logout} className="mt-8 bg-transparent border-cyan-400 text-cyan-400 hover:bg-cyan-400 hover:text-black transition-colors duration-300">
                    <LogOut className="mr-2 h-4 w-4"/>
                    Cerrar Sesión
                </Button>
            </motion.div>
        </div>
    );
}
