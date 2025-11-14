"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { SignupForm } from '@/components/signup-form';
import { AnimatedParticles } from '@/components/ui/animated-particles';
import { AnimatedBackground } from '@/components/ui/animated-background';
import { cn } from '@/lib/utils';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function SignupPage() {
    const router = useRouter();

    return (
        <div className="min-h-screen flex items-center justify-center font-sans p-4">
            <div className={cn(
                "w-full max-w-3xl bg-transparent border-2 border-[#0ef] shadow-[0_0_25px_#0ef] transition-all duration-500 ease-in-out z-10 rounded-lg flex"
            )}>
                <div className="relative w-1/2 p-8 flex-col justify-center items-center text-center text-white hidden md:flex overflow-hidden rounded-l-lg">
                    <AnimatedBackground />
                    <AnimatedParticles />
                    <Image 
                        src="https://i.ibb.co/vCGfnpGW/Recurso-7.png" 
                        alt="Logo" 
                        width={150} 
                        height={150} 
                        className="animate-float z-10"
                    />
                    <h2 className="text-3xl font-bold text-[#0ef] mt-4 z-10">Crea tu Cuenta</h2>
                    <p className="text-gray-300 mt-2 z-10">Únete a nuestro portal de soporte y gestión.</p>
                     <Button asChild variant="link" className="mt-8 z-10 text-gray-300 hover:text-[#0ef]">
                        <Link href="/login">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Volver a Inicio de Sesión
                        </Link>
                    </Button>
                </div>
                <div className="w-full md:w-1/2 p-6 md:p-8 bg-gray-900/20 rounded-r-lg">
                   <SignupForm onSignupSuccess={() => router.push('/login')} />
                </div>
            </div>
        </div>
    );
}
