
"use client";

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export function TeamMembersCard() {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">Mis compañeros de equipo</CardTitle>
        <Button variant="link" asChild className="p-0 h-auto">
            <Link href="#">Ver reconocimientos</Link>
        </Button>
      </CardHeader>
      <CardContent className="flex items-center justify-center h-48">
        <p className="text-muted-foreground">No hay información de equipo disponible.</p>
      </CardContent>
    </Card>
  );
}
