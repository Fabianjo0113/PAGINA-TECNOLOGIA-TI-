
"use client";

import { Card, CardContent } from '@/components/ui/card';

export function TeamMembersCard() {
  return (
    <Card className="h-full">
      <CardContent className="flex items-center justify-center h-full min-h-[200px]">
        <p className="text-muted-foreground">No hay información de equipo disponible.</p>
      </CardContent>
    </Card>
  );
}
