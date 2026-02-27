"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import { SignupForm } from '@/components/signup-form';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { AnimatedBackground } from '@/components/ui/animated-background';
import { AnimatedParticles } from '@/components/ui/animated-particles';
import { Button } from '@/components/ui/button';

export default function SignupPage() {
    const router = useRouter();

    return (
        <div className="relative flex items-center justify-center min-h-screen overflow-hidden p-4">
            <AnimatedBackground />
            <AnimatedParticles />
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 max-w-6xl mx-auto bg-[#161623]/80 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl overflow-hidden">
                <div className="hidden md:flex flex-col justify-center items-center p-12 text-center border-r border-white/20">
                     <Image src="https://i.ibb.co/vCGfnpGW/Recurso-7.png" alt="Logo Gerencia de TI" width={120} height={120} />
                     <h2 className="text-3xl font-bold text-white mt-4">PORTAL DE GESTIÓN Y SOPORTE</h2>
                     <p className="text-gray-300 mt-2 text-sm">Crea tu cuenta para acceder a un mundo de soluciones eficientes.</p>
                     <div className="mt-8 text-xs text-gray-400">
                        <p>¿Ya tienes una cuenta?</p>
                        <Button variant="link" asChild className="text-[#0ef] h-auto p-0 hover:text-cyan-200">
                            <Link href="/login">
                               Inicia sesión aquí
                            </Link>
                        </Button>
                    </div>
                </div>
                <div className="p-8 md:p-12">
                    <SignupForm onSignupSuccess={() => router.push('/login')} />
                </div>
            </div>
        </div>
    )
}
