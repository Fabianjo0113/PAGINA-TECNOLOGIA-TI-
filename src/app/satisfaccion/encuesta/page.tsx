"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function EncuestaPage() {
    return (
        <div>
            <Card>
                <CardHeader>
                    <CardTitle>Encuesta de Satisfacción</CardTitle>
                    <CardDescription>
                        Por favor, responde las siguientes preguntas.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">
                        Aquí se mostrarán las preguntas de la encuesta dinámicamente según el perfil del usuario.
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
