

"use client";

import { useState, useEffect, useRef } from 'react';
import { getUserProfile, updateUserProfileByAdmin } from '@/lib/actions';
import type { UserProfileData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useParams, notFound } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Loader2, Save, Camera, ArrowLeft } from 'lucide-react';
import { storage } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import Link from 'next/link';
import EditUserProfileLoading from './loading';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { regions } from '@/lib/regional-data';
import { nomenclatureData } from '@/lib/nomenclatura-data';

const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};

const regionOptions = regions
  .filter(r => r.slug !== 'general')
  .flatMap(region =>
    region.subRegions
      ? region.subRegions.map(sub => ({ value: sub.name.toUpperCase(), label: sub.name }))
      : [{ value: region.name.toUpperCase(), label: region.name }]
  );
  
const cargoOptions = nomenclatureData.map(item => ({ value: item.cargo, label: item.cargo }));

const dependenciaOptions = [
    "Gerencia Regional", "Gerencia Exp Fidelizacion Cliente", "Gerencia Financiera", "Gerencia General",
    "Gerencia Mercadeo", "Gerencia Gestion del Riesgo", "Gerencia Redes Integrales",
    "Interoperabilidad", "Direccion de acceso a los servicios", "Gerencia TI"
].map(item => ({ value: item, label: item }));

export default function EditUserProfilePage() {
    const params = useParams<{ id: string }>();
    const userId = params.id;
    const router = useRouter();
    const { toast } = useToast();

    const [profile, setProfile] = useState<UserProfileData | null>(null);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [cargo, setCargo] = useState('');
    const [regional, setRegional] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [location, setLocation] = useState('');
    const [dependencia, setDependencia] = useState('');
    
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        async function fetchProfile() {
            if (!userId) return;
            const userProfile = await getUserProfile(userId);
            if (!userProfile) {
                notFound();
            } else {
                setProfile(userProfile);
                setFirstName(userProfile.firstName || '');
                setLastName(userProfile.lastName || '');
                setCargo(userProfile.cargo || '');
                setRegional(userProfile.regional || '');
                setPhoneNumber(userProfile.phoneNumber || '');
                setLocation(userProfile.location || '');
                setDependencia(userProfile.dependencia || '');
                setImagePreview(userProfile.photoURL || null);
            }
            setLoading(false);
        }
        fetchProfile();
    }, [userId]);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setImageFile(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };
    
    const handleSaveChanges = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!userId) return;

        setIsSaving(true);
        try {
            let photoURL = profile?.photoURL;
            if (imageFile) {
                toast({ title: "Subiendo imagen...", description: "Por favor espera." });
                const storageRef = ref(storage, `profile-pictures/${userId}/${imageFile.name}`);
                await uploadBytes(storageRef, imageFile);
                photoURL = await getDownloadURL(storageRef);
            }

            const dataToUpdate: Partial<UserProfileData> = {
                firstName,
                lastName,
                displayName: `${firstName} ${lastName}`.trim(),
                cargo,
                regional,
                phoneNumber,
                location,
                dependencia,
                photoURL: photoURL || '',
            };

            const result = await updateUserProfileByAdmin(userId, dataToUpdate);

            if (result.success) {
                toast({
                    title: "Perfil Actualizado",
                    description: "Los datos del usuario han sido actualizados.",
                });
                router.push(`/admin/users/${userId}`);
            } else {
                throw new Error(result.error || "No se pudo actualizar el perfil.");
            }

        } catch (error: any) {
            console.error("Error updating profile: ", error);
            toast({
                title: "Error",
                description: "No se pudo actualizar el perfil. " + error.message,
                variant: "destructive",
            });
        } finally {
            setIsSaving(false);
        }
    };

    if (loading) {
      return <EditUserProfileLoading />;
    }

    if (!profile) {
      return null;
    }

    return (
        <div className="w-full">
            <Button variant="outline" asChild className="mb-6">
                <Link href={`/admin/users/${userId}`}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Perfil
                </Link>
            </Button>
            <Card className="w-full max-w-3xl mx-auto">
                <form onSubmit={handleSaveChanges}>
                    <CardHeader>
                        <CardTitle>Editar Perfil de Usuario</CardTitle>
                        <CardDescription>Modifica la información del usuario {profile.displayName}.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="flex items-center space-x-4">
                           <div className="relative group">
                            <Avatar className="h-20 w-20">
                              <AvatarImage src={imagePreview || undefined} alt={profile.displayName || 'Avatar'} />
                              <AvatarFallback>{getInitials(profile.displayName)}</AvatarFallback>
                            </Avatar>
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex items-center justify-center rounded-full transition-opacity cursor-pointer"
                                aria-label="Cambiar foto de perfil"
                            >
                                <Camera className="h-6 w-6 text-white opacity-0 group-hover:opacity-100" />
                            </button>
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleImageChange}
                                className="hidden"
                                accept="image/png, image/jpeg"
                            />
                          </div>
                          <div>
                            <h2 className="text-xl font-bold">{profile.displayName || 'Usuario'}</h2>
                            <p className="text-sm text-muted-foreground">{profile.email}</p>
                          </div>
                        </div>
                        
                        <div className="space-y-4">
                           <div className="grid grid-cols-2 gap-4">
                             <div className="space-y-2">
                               <Label htmlFor="firstName">Nombres</Label>
                               <Input id="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                             </div>
                             <div className="space-y-2">
                               <Label htmlFor="lastName">Apellidos</Label>
                               <Input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} />
                             </div>
                           </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="cargo">Cargo</Label>
                                    <Select value={cargo} onValueChange={setCargo} disabled={isSaving}>
                                        <SelectTrigger id="cargo">
                                            <SelectValue placeholder="Seleccionar cargo" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {cargoOptions.map(option => (
                                                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                 <div className="space-y-2">
                                    <Label htmlFor="dependencia">Dependencia</Label>
                                    <Select value={dependencia} onValueChange={setDependencia} disabled={isSaving}>
                                        <SelectTrigger id="dependencia">
                                            <SelectValue placeholder="Seleccionar dependencia" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {dependenciaOptions.map(option => (
                                                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label htmlFor="telefono">Teléfono</Label>
                                  <Input id="telefono" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="Número de teléfono"/>
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="ubicacion">Ubicación</Label>
                                  <Input id="ubicacion" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Ubicación"/>
                                </div>
                           </div>
                           <div className="space-y-2">
                                <Label htmlFor="regional">Regional</Label>
                                <Select value={regional} onValueChange={setRegional} disabled={isSaving}>
                                    <SelectTrigger id="regional">
                                        <SelectValue placeholder="Seleccionar regional..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {regionOptions.map(option => (
                                            <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter className="flex justify-end pt-4 gap-2">
                        <Button type="button" variant="outline" onClick={() => router.back()}>Cancelar</Button>
                        <Button type="submit" disabled={isSaving}>
                          {isSaving ? (
                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...</>
                          ) : (
                            <><Save className="mr-2 h-4 w-4" /> Guardar Cambios</>
                          )}
                        </Button>
                    </CardFooter>
                </form>
            </Card>
        </div>
    );
}
