
"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wrench } from "lucide-react";

export default function PlaceholderPage() {
  return (
    <Card className="w-full h-full flex flex-col items-center justify-center text-center p-8">
      <CardHeader>
        <div className="mx-auto bg-yellow-100 p-4 rounded-full">
            <Wrench className="h-12 w-12 text-yellow-600" />
        </div>
        <CardTitle className="mt-4 text-2xl">Página en Mantenimiento</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">
            Esta sección está siendo revisada para corregir un error. <br/> Estará disponible nuevamente a la brevedad. Disculpe las molestias.
        </p>
      </CardContent>
    </Card>
  );
}
