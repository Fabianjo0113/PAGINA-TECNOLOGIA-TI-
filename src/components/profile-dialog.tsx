
"use client";

import { useState, useEffect, useRef } from 'react';
import { onAuthStateChanged, updateProfile, type User } from 'firebase/auth';
import { auth, db, storage } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useToast } from "@/hooks/use-toast";
import Image from 'next/image';

import {
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Loader2, Save, Camera, Pencil, X, User as UserIcon, Mail, Phone, MapPin, Building, Briefcase, Calendar } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { nomenclatureData } from '@/lib/nomenclatura-data';
import { regions } from '@/lib/regional-data';
import { Badge } from './ui/badge';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { getRolesAndPermissions, updateUserProfileByAdmin } from '@/lib/actions/users';
import { getPlantaPersonal } from '@/lib/actions/planta-personal';
import type { PlantaPersonalData, UserProfileData, Permission, RoleData } from '@/lib/schema';
import { PermissionsForm } from './permissions-form';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';


const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';

const getInitials = (name?: string | null): string => {
  if (!name) return 'U';
  const names = name.split(' ');
  const initials = names.map((n) => n[0]).join('');
  return initials.substring(0, 2).toUpperCase();
};

const regionOptions = regions
  .filter(r => r.slug !== 'general')
  .flatMap(region =>
    region.subRegions
      ? region.subRegions.map(sub => ({ value: sub.name.toUpperCase(), label: sub.name }))
      : [{ value: region.name.toUpperCase(), label: region.name }]
  )
  .filter(option => option.value);
  
const cargoOptions = nomenclatureData.map(item => ({ value: item.cargo, label: item.cargo })).filter(option => option.value);


export function ProfileDialog({ user, onClose }: { user: UserProfileData; onClose: () => void }) {
    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    const [plantaPersonal, setPlantaPersonal] = useState<(PlantaPersonalData & { id: string })[]>([]);
    const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
    
    // Form state
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [cargo, setCargo] = useState('');
    const [regional, setRegional] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [location, setLocation] = useState('');
    const [documentoIdentidad, setDocumentoIdentidad] = useState('');
    const [dependencia, setDependencia] = useState('');
    const [nombreSuperior, setNombreSuperior] = useState('');
    const [cargoSuperior, setCargoSuperior] = useState('');
    const [individualPermissions, setIndividualPermissions] = useState<string[]>([]);
    
    // State for photo
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();
    
    useEffect(() => {
        async function fetchInitialData() {
            const [personal, permsData] = await Promise.all([
              getPlantaPersonal(),
              getRolesAndPermissions()
            ]);
            setPlantaPersonal(personal);
            setAllPermissions(permsData.permissions);
        }
        fetchInitialData();
    }, []);

    useEffect(() => {
        const currentUser = auth.currentUser;
        const currentUserIsAdmin = currentUser?.email?.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
        setIsAdmin(currentUserIsAdmin);

        setImagePreview(user.photoURL);
        setFirstName(user.firstName || '');
        setLastName(user.lastName || '');
        setPhoneNumber(user.phoneNumber || '');
        
        const personalInfo = plantaPersonal.find(p => p.correo?.toLowerCase() === user.email?.toLowerCase());
        
        setCargo(personalInfo?.descripcion_cargo || user.cargo || (currentUserIsAdmin ? '' : 'AUXILIAR DE SERVICIO TI'));
        setDependencia(personalInfo?.nombre_centro_costo || user.dependencia || '');
        
        setRegional(user.regional || '');
        setLocation(user.location || '');
        setDocumentoIdentidad(user.documentoIdentidad || '');
        setNombreSuperior(user.nombreSuperior || '');
        setCargoSuperior(user.cargoSuperior || '');
        setIndividualPermissions(user.individualPermissions || []);
        
        setLoading(false);
    }, [user, plantaPersonal]);


    useEffect(() => {
      if (nombreSuperior) {
        const superior = plantaPersonal.find(p => `${p.nombres} ${p.apellidos}`.trim() === nombreSuperior.trim());
        if (superior) {
          setCargoSuperior(superior.descripcion_cargo || '');
          setDependencia(superior.nombre_centro_costo || '');
        }
      } else {
        // If no superior is selected, reset cargoSuperior, but keep dependencia from the user's own record if it exists
        setCargoSuperior('');
        const personalInfo = plantaPersonal.find(p => p.correo?.toLowerCase() === user.email?.toLowerCase());
        setDependencia(personalInfo?.nombre_centro_costo || user.dependencia || '');
      }
    }, [nombreSuperior, plantaPersonal, user.email, user.dependencia]);


    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };
    
    const handleSaveChanges = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            let photoURL = user.photoURL;
            if (imageFile) {
                toast({ title: "Subiendo imagen..." });
                const storageRef = ref(storage, `profile-pictures/${user.id}/${imageFile.name}`);
                await uploadBytes(storageRef, imageFile);
                photoURL = await getDownloadURL(storageRef);
            }
            const newDisplayName = `${firstName} ${lastName}`.trim();
            
            const dataToSave = {
                firstName, lastName, displayName: newDisplayName, photoURL: photoURL || '', phoneNumber, location,
                cargo, regional, documentoIdentidad, dependencia, nombreSuperior, cargoSuperior, individualPermissions
            };

            const result = await updateUserProfileByAdmin(user.id!, dataToSave);

            if (result.success) {
                toast({ title: "Perfil Actualizado", description: "Los datos del usuario han sido actualizados." });
                setIsEditing(false);
                setImageFile(null);
                onClose();
            } else {
                throw new Error(result.error || "No se pudo actualizar el perfil.");
            }
            
        } catch (error: any) {
            console.error("Error updating profile: ", error);
            toast({ title: "Error", description: `No se pudo actualizar el perfil. ${error.message}`, variant: "destructive" });
        } finally {
            setIsSaving(false);
        }
    };
    
    const getDisplayName = () => `${firstName || user.firstName} ${lastName || user.lastName}`.trim();

    const formatDate = (dateValue: any) => {
        if (!dateValue) return 'N/A';
        const date = new Date(dateValue);
        if (isNaN(date.getTime())) {
            // If it's a Firestore timestamp, it might be an object { seconds, nanoseconds }
             if (dateValue && typeof dateValue.seconds === 'number') {
                const firestoreDate = new Date(dateValue.seconds * 1000);
                if (!isNaN(firestoreDate.getTime())) {
                    return format(firestoreDate, "dd 'de' MMMM, yyyy", { locale: es });
                }
            }
            return 'Fecha inválida';
        }
        return format(date, "dd 'de' MMMM, yyyy", { locale: es });
    };

    const superiorOptions = plantaPersonal
        .map(p => ({
            value: `${p.nombres || ''} ${p.apellidos || ''}`.trim(),
            label: `${p.nombres || ''} ${p.apellidos || ''}`.trim(),
        }))
        .filter(p => p.value);

    return (
        <>
            {loading ? (
                <div className="p-6"><Skeleton className="h-96 w-full" /></div>
            ) : isEditing ? (
                <form onSubmit={handleSaveChanges}>
                     <DialogHeader className="bg-primary text-primary-foreground p-4 rounded-t-lg">
                        <DialogTitle>Editar Perfil</DialogTitle>
                        <DialogDescription className="text-primary-foreground/80">Modifica la información y los permisos individuales del usuario.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-6 py-6 max-h-[70vh] overflow-y-auto px-6">
                        <div className="flex items-center space-x-4 p-4 border rounded-lg bg-muted/50">
                           <div className="relative group">
                            <Avatar className="h-20 w-20"><AvatarImage src={imagePreview || undefined} alt={getDisplayName() || 'Avatar'} /><AvatarFallback>{getInitials(getDisplayName())}</AvatarFallback></Avatar>
                            <button type="button" onClick={() => fileInputRef.current?.click()} className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex items-center justify-center rounded-full transition-opacity cursor-pointer" aria-label="Cambiar foto de perfil"><Camera className="h-6 w-6 text-white opacity-0 group-hover:opacity-100" /></button>
                            <input type="file" ref={fileInputRef} onChange={handleImageChange} className="hidden" accept="image/png, image/jpeg" />
                          </div>
                          <div><h2 className="text-xl font-bold">{getDisplayName() || 'Usuario'}</h2><p className="text-sm text-muted-foreground">{user.email}</p></div>
                        </div>
                        
                        <Card>
                          <CardHeader><CardTitle>Información Personal</CardTitle></CardHeader>
                          <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div className="space-y-2"><Label htmlFor="firstName">Nombres</Label><Input id="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} /></div>
                              <div className="space-y-2"><Label htmlFor="lastName">Apellidos</Label><Input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} /></div>
                              <div className="space-y-2"><Label htmlFor="documentoIdentidad">Documento</Label><Input id="documentoIdentidad" value={documentoIdentidad} onChange={(e) => setDocumentoIdentidad(e.target.value)} placeholder="Tu documento"/></div>
                            </div>
                            <div className="space-y-2"><Label htmlFor="email">Correo Electrónico</Label><Input id="email" type="email" value={user.email || ''} disabled /></div>
                          </CardContent>
                        </Card>
                        
                        <Card>
                            <CardHeader><CardTitle>Detalles del Puesto</CardTitle></CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                     <div className="space-y-2">
                                      <Label htmlFor="cargo">Cargo</Label>
                                      {isAdmin ? ( 
                                        <Select value={cargo} onValueChange={setCargo}>
                                            <SelectTrigger id="cargo"><SelectValue placeholder="Seleccionar cargo..." /></SelectTrigger>
                                            <SelectContent>{cargoOptions.map(option => (<SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>))}</SelectContent>
                                        </Select>
                                       ) : ( <Input id="cargo" value={cargo} readOnly className="bg-muted"/> )}
                                    </div>
                                     <div className="space-y-2">
                                       <Label htmlFor="dependencia">Dependencia</Label>
                                       <Input id="dependencia" value={dependencia} readOnly className="bg-muted" />
                                    </div>
                                     <div className="space-y-2">
                                        <Label htmlFor="nombreSuperior">Nombre Superior</Label>
                                        <Select value={nombreSuperior} onValueChange={setNombreSuperior}>
                                            <SelectTrigger id="nombreSuperior"><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                                            <SelectContent>
                                                 {superiorOptions.map(option => (
                                                    <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2"><Label htmlFor="cargoSuperior">Cargo Superior</Label><Input id="cargoSuperior" value={cargoSuperior} readOnly className="bg-muted" /></div>
                                </div>
                            </CardContent>
                        </Card>
                        
                        <Card>
                            <CardHeader><CardTitle>Ubicación y Contacto</CardTitle></CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2"><Label htmlFor="telefono">Teléfono</Label><Input id="telefono" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="Añade tu número"/></div>
                                    <div className="space-y-2">
                                        <Label htmlFor="regional">Regional</Label>
                                        <Select value={regional} onValueChange={setRegional}>
                                            <SelectTrigger id="regional"><SelectValue placeholder="Seleccionar regional..." /></SelectTrigger>
                                            <SelectContent>
                                                {regionOptions.map(option => (
                                                    <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="space-y-2"><Label htmlFor="ubicacion">Ubicación/Dirección</Label><Input id="ubicacion" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Tu dirección"/></div>
                            </CardContent>
                        </Card>
                         
                        {isAdmin && (
                          <Card>
                            <CardHeader><CardTitle>Permisos Individuales</CardTitle></CardHeader>
                            <CardContent>
                              <p className="text-xs text-muted-foreground mb-4">Asigna permisos específicos a este usuario además de los de su rol.</p>
                              <PermissionsForm 
                                  initialPermissions={individualPermissions} 
                                  allPermissions={allPermissions}
                                  onSubmit={(updatedPermissions) => setIndividualPermissions(updatedPermissions)}
                                  isSubmittingForParent={true}
                              />
                            </CardContent>
                          </Card>
                        )}
                    </div>
                    <DialogFooter className="gap-2 p-6 pt-0">
                        <Button type="button" variant="ghost" onClick={() => setIsEditing(false)} disabled={isSaving}>Cancelar</Button>
                        <Button type="submit" disabled={isSaving}>{isSaving ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Guardando...</>) : (<><Save className="mr-2 h-4 w-4" />Guardar Cambios</>)}</Button>
                    </DialogFooter>
                </form>
            ) : (
                <>
                    <Card className="shadow-none border-none">
                        <CardHeader className="bg-primary text-primary-foreground flex flex-col items-center text-center p-6 rounded-t-lg">
                            <Avatar className="h-24 w-24 mb-3 border-4 border-background shadow-md">
                                <AvatarImage src={user.photoURL || undefined} alt={user.displayName || 'Avatar'} />
                                <AvatarFallback className="text-2xl">{getInitials(user.displayName)}</AvatarFallback>
                            </Avatar>
                            <h2 className="text-2xl font-bold">{user.displayName}</h2>
                            <p className="text-sm text-primary-foreground/80">{user.email}</p>
                            <div className="flex flex-wrap justify-center gap-2 pt-2">
                                {(Array.isArray(user.role) ? user.role : [user.role || 'usuario']).map(r => 
                                    <Badge key={r} variant="secondary" className="capitalize bg-white/20 text-white border-none">{r.replace(/_/g, ' ')}</Badge>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent className="p-6 space-y-6">
                             <div className="space-y-4">
                                <h3 className="font-semibold text-foreground">Información de Contacto</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 text-sm">
                                    <div className="flex items-start gap-3"><Phone className="h-4 w-4 mt-0.5 text-muted-foreground" /><div><p className="text-sm font-medium">Teléfono</p><p className="text-sm text-muted-foreground">{user.phoneNumber || "No especificado"}</p></div></div>
                                    <div className="flex items-start gap-3"><MapPin className="h-4 w-4 mt-0.5 text-muted-foreground" /><div><p className="text-sm font-medium">Ubicación</p><p className="text-sm text-muted-foreground">{user.location || "No especificado"}</p></div></div>
                                </div>
                            </div>
                             <div className="space-y-4">
                                <h3 className="font-semibold text-foreground">Detalles del Puesto</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                    <div className="flex items-start gap-3"><Briefcase className="h-4 w-4 mt-0.5 text-muted-foreground" /><div><p className="text-sm font-medium">Cargo</p><p className="text-sm text-muted-foreground">{user.cargo || "No especificado"}</p></div></div>
                                    <div className="flex items-start gap-3"><Building className="h-4 w-4 mt-0.5 text-muted-foreground" /><div><p className="text-sm font-medium">Regional</p><p className="text-sm text-muted-foreground">{user.regional || "No especificado"}</p></div></div>
                                    <div className="flex items-start gap-3 md:col-span-2"><Calendar className="h-4 w-4 mt-0.5 text-muted-foreground" /><div><p className="text-sm font-medium">Miembro desde</p><p className="text-sm text-muted-foreground">{formatDate(user.createdAt)}</p></div></div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <DialogFooter className="gap-2">
                        <Button type="button" variant="outline" onClick={onClose}>Cerrar</Button>
                        <Button type="button" variant="default" onClick={() => setIsEditing(true)}>
                            <Pencil className="mr-2 h-4 w-4" /> Editar Perfil
                        </Button>
                        <Button asChild>
                            <a href={`mailto:${user.email}`}><Mail className="mr-2 h-4 w-4" /> Contactar</a>
                        </Button>
                    </DialogFooter>
                </>
            )}
        </>
    );
}
