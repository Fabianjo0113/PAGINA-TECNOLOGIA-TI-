
"use client";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Phone, Mail, MapPin, Building, Edit, User } from 'lucide-react';
import type { Extension } from '@/lib/data';
import Image from 'next/image';
import { cn } from '@/lib/utils';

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
          <span key={index} className="bg-yellow-200 font-bold text-yellow-800 rounded-sm px-0.5">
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
    <div className={cn("card-standard flex-row h-full")}>
        <div className="relative w-24 h-full flex-shrink-0">
          <Image
            src={extension.imageUrl || 'https://picsum.photos/seed/1/200/300'}
            alt={`Foto de ${extension.name}`}
            fill
            className="object-cover rounded-l-xl"
          />
        </div>
        <div className="flex flex-col flex-grow">
          <CardHeader className="p-3">
            <CardTitle className="text-base leading-tight">
              {highlightMatch(extension.name, searchTerm)}
            </CardTitle>
            <CardDescription className="text-xs">
              {highlightMatch(extension.department, searchTerm)}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-3 pt-0 text-xs text-muted-foreground space-y-1 flex-grow">
            <div className="flex items-center gap-2">
              <Phone className="h-3 w-3" />
              <span>Ext: {highlightMatch(extension.extension, searchTerm)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-3 w-3" />
              <span>{highlightMatch(extension.celular, searchTerm)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Building className="h-3 w-3" />
              <span>{highlightMatch(extension.regional, searchTerm)}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-3 w-3" />
              <span>{highlightMatch(extension.location || 'N/A', searchTerm)}</span>
            </div>
          </CardContent>
          {onEdit && (
            <CardFooter className="p-3 pt-0">
              <Button variant="outline" size="sm" onClick={() => onEdit(extension)} className="w-full h-8 text-xs">
                <Edit className="mr-2 h-3 w-3" />
                Editar
              </Button>
            </CardFooter>
          )}
        </div>
    </div>
  );
}
