import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Hand } from "lucide-react";

export default function MainMenuPage() {
  return (
    <div className="flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-2xl text-center">
        <CardHeader>
          <CardTitle className="flex items-center justify-center gap-2 text-2xl">
            <Hand className="h-7 w-7 text-primary" />
            ¡Bienvenido a SignEase!
          </CardTitle>
          <CardDescription>Tu centro de gestión de actas.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Usa el menú de navegación a la izquierda para empezar a crear o consultar tus actas.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
