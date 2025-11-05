
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const teamMembers = [
    { name: "Fabian Jose Carbal Gonzalez", role: "Líder Técnico y Desarrollador", avatar: "/path/to/fabian.jpg" },
    { name: "Jose Gregorio Dominguez Madera", role: "Líder de Procesos y QA", avatar: "/path/to/jose.jpg" },
];

export function TeamMembersCard() {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Equipo de Desarrollo</CardTitle>
        <CardDescription className="text-xs">Conoce al equipo detrás del portal.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
            {teamMembers.map(member => (
                <div key={member.name} className="flex items-center gap-4">
                    <Avatar>
                        <AvatarImage src={member.avatar} alt={member.name} />
                        <AvatarFallback>{member.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                    </Avatar>
                    <div>
                        <p className="text-sm font-semibold">{member.name}</p>
                        <p className="text-xs text-muted-foreground">{member.role}</p>
                    </div>
                </div>
            ))}
        </div>
      </CardContent>
    </Card>
  );
}
