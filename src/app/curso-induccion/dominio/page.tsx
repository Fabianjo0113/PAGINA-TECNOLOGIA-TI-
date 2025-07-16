
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, ArrowRight, PlayCircle } from 'lucide-react';

export default function DomainAccessPage() {
  const videoUrl = "https://mutualsereps.sharepoint.com/sites/COMPETENCIASBASICASTECNOLOGICASYOFIMATICAS/_layouts/15/embed.aspx?UniqueId=555bc541-f3cf-4a24-8cf9-e376dd8572c0&embed=%7B%22ust%22%3Atrue%2C%22hv%22%3A%22Read%22%7D&referrer=StreamWebApp&referrerScenario=EmbedDialog.Create";

  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Lección: Ingreso al Dominio Corporativo</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Curso
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Procedimiento de Ingreso al Dominio</CardTitle>
          <CardDescription>
            Sigue los pasos de este video para conectar tu equipo al dominio corporativo de Mutual Ser.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-gray-100 dark:bg-gray-800 p-6 rounded-lg text-center">
            <h3 className="text-lg font-semibold mb-4">Tutorial en Video</h3>
            <p className="text-muted-foreground mb-6">
              Haz clic en el botón de abajo para ver el video tutorial en una nueva pestaña.
            </p>
            <Button asChild size="lg">
              <a href={videoUrl} target="_blank" rel="noopener noreferrer">
                <PlayCircle className="mr-2 h-5 w-5" />
                Ver Video
              </a>
            </Button>
          </div>
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 text-yellow-800">
            <p className="font-semibold">Importante</p>
            <p>Recuerda que para realizar estos pasos ya debes tener tu usuario y contraseña asignado.</p>
          </div>
        </CardContent>
      </Card>
      
      <div className="flex justify-end">
          <Button asChild>
              <Link href="/curso-induccion/contrasena">
                Siguiente Lección <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
          </Button>
      </div>
    </div>
  );
}
