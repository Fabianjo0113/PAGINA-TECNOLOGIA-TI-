
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Bot } from 'lucide-react';
import Link from 'next/link';

export function AiFeaturesCard() {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-500/10 rounded-full">
                <Bot className="h-6 w-6 text-purple-600" />
            </div>
            <div>
                <CardTitle>Asistentes con IA</CardTitle>
                <CardDescription>Herramientas inteligentes (Próximamente).</CardDescription>
            </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-muted-foreground">
        <p>Las funcionalidades de IA están temporalmente deshabilitadas para resolver problemas de instalación.</p>
      </CardContent>
    </Card>
  );
}
