
"use client";

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

// Placeholder data - in a real app, this would come from an API
const teamMembers = [
  {
    name: 'FRANCISCO JOSE ALFARO NIETO',
    role: 'Analista De TI Nivel 2',
    email: 'fjalfaro@mutualser.org',
    avatar: 'https://placehold.co/100x100.png',
  },
  {
    name: 'CARLOS ALBERTO IBAÑEZ PAREDES',
    role: 'Analista De TI',
    email: 'calbanez@mutualser.org',
    avatar: '', // Will use fallback
  },
  {
    name: 'OSVALDO ROMERO CONTRERAS',
    role: 'Analista De TI Nivel 2',
    email: 'oromero@mutualser.org',
    avatar: 'https://placehold.co/100x100.png',
  },
  {
    name: 'JOSE GREGORIO DOMINGUEZ MADERA',
    role: 'Auxiliar De Servicio TI',
    email: 'jdominguez@mutualser.org',
    avatar: 'https://placehold.co/100x100.png',
  },
];

const getInitials = (name: string) => {
  return name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('');
};

export function TeamMembersCard() {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg">Mis compañeros de equipo</CardTitle>
        <Button variant="link" asChild className="p-0 h-auto">
            <Link href="#">Ver reconocimientos</Link>
        </Button>
      </CardHeader>
      <CardContent>
        <ul className="space-y-4">
          {teamMembers.map((member) => (
            <li key={member.email} className="flex items-center gap-4">
              <Avatar>
                <AvatarImage src={member.avatar} alt={member.name} data-ai-hint="person"/>
                <AvatarFallback>{getInitials(member.name)}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <p className="text-sm font-semibold">{member.name}</p>
                <p className="text-xs text-muted-foreground">{member.role}</p>
                <p className="text-xs text-muted-foreground">{member.email}</p>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
