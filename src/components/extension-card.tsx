"use client";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Phone, Mail, MapPin, Building, Edit, User } from 'lucide-react';
import type { Extension } from '@/lib/data';
import Image from 'next/image';

interface ExtensionCardProps {
  extension: Extension;
  searchTerm: string;
  onEdit?: (extension: Extension) => void;
}

const highlightMatch = (text: string, term: string) => {
  if (!term.trim()) return text;
  const regex = new RegExp(`(${term})`, 'gi');
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, index) =>
        regex.test(part) ? (
          <span key={index} className="bg-yellow-200 font-bold text-yellow-800">
            {part}
          </span>
        ) : (
          part
        )
      )}
    </>
  );
};


export function ExtensionCard({ extension, searchTerm, onEdit }: ExtensionCardProps) {
  return (
    <Card className="flex flex-col h-full overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
      <CardHeader className="p-0">
        <div className="relative aspect-video w-full overflow-hidden">
          <Image
            src={extension.imageUrl || 'https://picsum.photos/seed/1/600/400'}
            alt={`Foto de ${extension.name}`}
            fill
            className="object-cover"
          />
        </div>
      </CardHeader>
      <CardContent className="p-4 flex-grow">
        <CardTitle className="text-lg">
          {highlightMatch(extension.name, searchTerm)}
        </CardTitle>
        <CardDescription className="text-sm">
          {highlightMatch(extension.department, searchTerm)}
        </CardDescription>

        <div className="mt-4 space-y-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4" />
            <span>Ext: {highlightMatch(extension.extension, searchTerm)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4" />
            <span>{highlightMatch(extension.celular, searchTerm)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            <span>{highlightMatch(extension.location || 'N/A', searchTerm)}</span>
          </div>
           <div className="flex items-center gap-2">
            <User className="h-4 w-4" />
            <span>{highlightMatch(extension.address || 'N/A', searchTerm)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Building className="h-4 w-4" />
            <span>{highlightMatch(extension.regional, searchTerm)}</span>
          </div>
        </div>
      </CardContent>
       {onEdit && (
        <CardFooter className="p-4 pt-0">
          <Button variant="outline" size="sm" onClick={() => onEdit(extension)}>
            <Edit className="mr-2 h-4 w-4" />
            Editar
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}