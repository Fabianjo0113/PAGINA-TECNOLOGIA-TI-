
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { Bot } from 'lucide-react';
import Link from 'next/link';

const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Buenos días";
    if (hour < 18) return "Buenas tardes";
    return "Buenas noches";
}

export function WelcomeCard() {
  const { user } = useAuth();
  const greeting = getGreeting();
  const userName = user?.displayName || 'Usuario';

  return (
    <Card className="bg-gradient-to-r from-[#003366] to-[#0055A4] text-white shadow-lg">
        <CardHeader>
            <CardTitle className="text-xl">{greeting}, {userName}!</CardTitle>
            <CardDescription className="text-gray-200 text-xs">
                Bienvenido al Portal Integrado de Soporte y Gestión de TI.
            </CardDescription>
        </CardHeader>
        <CardContent>
            <p className="text-sm">Desde aquí puedes acceder a todas las herramientas y recursos que necesitas para tus labores diarias. Si tienes alguna duda, puedes consultar a nuestro <Link href="/knowledge-base" className="font-semibold underline hover:text-cyan-300 transition-colors">asistente con IA <Bot className="inline-block h-4 w-4" /></Link>.</p>
        </CardContent>
    </Card>
  );
}
