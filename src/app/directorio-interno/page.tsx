
"use client";

import { useState, useMemo, useEffect } from 'react';
import Image from 'next/image';
import { Input } from '@/components/ui/input';
import { Search, ChevronDown, Loader, PlusCircle } from 'lucide-react';
import type { Extension, Regional } from '@/lib/data';
import { ExtensionCard } from '@/components/extension-card';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { ExtensionForm } from '@/components/extension-form';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

export default function DirectorioInternoPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [extensions, setExtensions] = useState<Extension[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDepartment, setSelectedDepartment] = useState<string>('Todos');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingExtension, setEditingExtension] = useState<Extension | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const fetchExtensions = async () => {
      try {
        const response = await fetch('/api/extensions');
        const data = await response.json();
        setExtensions(data);
      } catch (error) {
        console.error('Error fetching extensions:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchExtensions();
  }, []);
  
  const handleEdit = (extension: Extension) => {
    setEditingExtension(extension);
    setIsFormOpen(true);
  };
  
  const handleAdd = () => {
    setEditingExtension(null);
    setIsFormOpen(true);
  };

  const handleFormClose = () => {
    setIsFormOpen(false);
    setEditingExtension(null);
  };
  
  const handleFormSave = (savedExtension: Extension) => {
    if (editingExtension) {
      setExtensions(extensions.map(ext => ext.id === savedExtension.id ? savedExtension : ext));
    } else {
      setExtensions([...extensions, { ...savedExtension, id: Date.now() }]);
    }
    handleFormClose();
  };
  
  const handleRegionalChange = (value: string) => {
    setSelectedDepartment(value);
    setSearchTerm('');
  };

  const regionalGroups: Regional[] = [
    'ATLANTICO',
    'MAGDALENA',
    'Bolívar Norte',
    'Bolívar Centro',
    'Bolívar Sur',
    'Córdoba Bajo Sinú',
    'Córdoba Alto Sinú',
    'CENTRAL',
    'SUCRE',
  ];

  const filteredExtensions = useMemo(() => {
    let results = extensions;

    if (selectedDepartment !== 'Todos') {
      results = results.filter(ext => {
        const regionalMap: {[key: string]: string} = {
            'Bolívar Norte': 'BOLIVAR NORTE',
            'Bolívar Centro': 'BOLIVAR CENTRO',
            'Bolívar Sur': 'BOLIVAR SUR',
            'Córdoba Bajo Sinú': 'REGIONAL CORDOBA', // Assuming this maps, adjust if needed
            'Córdoba Alto Sinú': 'REGIONAL CORDOBA', // Assuming this maps, adjust if needed
            'ATLANTICO': 'REGIONAL ATLANTICO',
            'MAGDALENA': 'REGIONAL MAGDALENA',
            'SUCRE': 'REGIONAL SUCRE',
            'CENTRAL': 'CENTRAL' // Or whatever the data value is
        };
        const mappedRegional = regionalMap[selectedDepartment] || selectedDepartment;
        // This logic might need adjustment depending on how sub-regions are stored in the data
        if(selectedDepartment.includes('Bolívar') || selectedDepartment.includes('Córdoba')){
           return ext.regional === mappedRegional || ext.regional.includes(mappedRegional);
        }
        return ext.regional === mappedRegional;
      });
    }

    if (searchTerm.trim()) {
      const lowercasedTerm = searchTerm.toLowerCase();
      results = results.filter(
        (ext: Extension) =>
          ext.name.toLowerCase().includes(lowercasedTerm) ||
          ext.department.toLowerCase().includes(lowercasedTerm) ||
          ext.extension.includes(searchTerm) ||
          ext.celular.includes(searchTerm) ||
          ext.location?.toLowerCase().includes(lowercasedTerm) ||
          ext.address?.toLowerCase().includes(lowercasedTerm)
      );
    } else if (selectedDepartment === 'Todos') {
      return [];
    }


    return results;
  }, [searchTerm, extensions, selectedDepartment]);
  
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <main className="flex-1 container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <header className="text-center mb-12">
            <h1 className="text-4xl font-bold text-foreground tracking-tight sm:text-5xl">
              DIRECTORIO TELEFONICO MUTUAL SER
            </h1>
            <p className="mt-4 text-xl text-muted-foreground">
              Colaboradores MutualSER EPS
            </p>
          </header>

          <div className="flex items-center justify-end space-x-2 mb-6">
            <Switch id="admin-mode" checked={isAdmin} onCheckedChange={setIsAdmin} />
            <Label htmlFor="admin-mode">Admin Mode</Label>
          </div>
          
          <div className="sticky top-4 z-10 bg-background/80 backdrop-blur-sm rounded-lg p-4 mb-8 flex flex-col md:flex-row items-center gap-4">
            <div className="relative w-full md:flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Busca por nombre, departamento o extensión..."
                className="pl-12 pr-4 py-3 h-12 text-base w-full rounded-md border-2 border-border focus:ring-primary bg-background"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search extensions"
              />
            </div>
            
            <div className="flex gap-4 w-full md:w-auto">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-full md:w-[280px] justify-between h-12 text-base">
                    {selectedDepartment === 'Todos' ? 'Seleccionar Regional' : selectedDepartment}
                    <ChevronDown className="h-4 w-4 opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56">
                  <DropdownMenuLabel>Filtrar por regional</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuRadioGroup value={selectedDepartment} onValueChange={handleRegionalChange}>
                    <DropdownMenuRadioItem value="Todos">Todos</DropdownMenuRadioItem>
                    <DropdownMenuSeparator />
                    {regionalGroups.map(group => (
                      <DropdownMenuRadioItem key={group} value={group}>{group}</DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>

              {isAdmin && (
                <Button onClick={handleAdd} className="h-12 text-base">
                  <PlusCircle className="mr-2 h-5 w-5" />
                  Agregar
                </Button>
              )}
            </div>
          </div>


          {loading ? (
             <div className="flex justify-center items-center py-16">
              <Loader className="h-8 w-8 animate-spin text-primary" />
             </div>
          ) : filteredExtensions.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredExtensions.map((ext) => (
                <ExtensionCard key={ext.id} extension={ext} searchTerm={searchTerm} onEdit={isAdmin ? handleEdit : undefined} />
              ))}
            </div>
          ) : (
            (selectedDepartment !== 'Todos' || searchTerm) && <div className="text-center py-16 px-4 bg-card rounded-lg border">
              <h2 className="text-2xl font-semibold text-foreground">No se encontraron extensiones</h2>
              <p className="mt-2 text-muted-foreground">Intenta con una búsqueda o filtro diferente.</p>
            </div>
          )}
        </div>
      </main>
      <footer className="py-6 text-center text-sm text-muted-foreground">
        <p>DIRECTORIO DE EXTENSIONES | Tu directorio de empresa, simplificado.</p>
      </footer>
      
      <ExtensionForm
        isOpen={isFormOpen}
        onClose={handleFormClose}
        onSave={handleFormSave}
        extension={editingExtension}
      />
    </div>
  );
}
