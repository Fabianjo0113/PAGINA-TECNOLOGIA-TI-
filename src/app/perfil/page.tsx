


"use client";

import { useState, useEffect, useRef } from 'react';
import { onAuthStateChanged, updateProfile, type User } from 'firebase/auth';
import { auth, db, storage } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Loader2, Save, Camera, Pencil, X, ArrowLeft } from 'lucide-react';
import PerfilLoading from '../../app/perfil/loading';
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { nomenclatureData } from '@/lib/nomenclatura-data';
import { regions } from '@/lib/regional-data';
import { dependenciaOptions } from '@/lib/options';
import { findPersonalByEmail, getPlantaPersonal } from '@/lib/actions/planta-personal';
import type { PlantaPersonalData, UserProfileData } from '@/lib/schema';
import { Combobox } from '@/components/ui/combobox';
import { AppShell } from '@/components/app-shell';

const regionOptions = regions
  .filter(r => r.slug !== 'general')
  .flatMap(region =>
    region.subRegions
      ? region.subRegions.map(sub => ({ value: sub.name, label: sub.name }))
      : [{ value: region.name, label: region.name }]
  );

const cargoOptions = nomenclatureData.map(item => ({ value: item.cargo, label: item.cargo }));

function PerfilPageComponent() {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [plantaPersonal, setPlantaPersonal] = useState<(PlantaPersonalData & { id: string })[]>([]);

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
  
  // State to hold initial data for cancellation
  const [initialData, setInitialData] = useState<Partial<UserProfileData>>({
    firstName: '',
    lastName: '',
    cargo: '',
    regional: '',
    phoneNumber: '',
    location: '',
    photoURL: null as string | null,
    documentoIdentidad: '',
    dependencia: '',
    nombreSuperior: '',
    cargoSuperior: '',
    role: 'usuario',
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    async function fetchPlantaData() {
        const personal = await getPlantaPersonal();
        setPlantaPersonal(personal);
    }
    fetchPlantaData();
  }, []);


  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        
        const userDocRef = doc(db, 'users', currentUser.uid);
        const userDocSnap = await getDoc(userDocRef);
        
        let profileData: Partial<UserProfileData> = { email: currentUser.email! };

        if (userDocSnap.exists()) {
            profileData = { ...profileData, ...userDocSnap.data() };
        } else {
            const personalData = await findPersonalByEmail(currentUser.email!);
            profileData = {
                ...profileData,
                firstName: personalData?.nombres || '',
                lastName: personalData?.apellidos || '',
                documentoIdentidad: personalData?.identificacion || '',
                cargo: personalData?.descripcion_cargo || "AUXILIAR DE SERVICIO TI",
            };
        }

        setUserProfile(profileData as UserProfileData);
        
        setFirstName(profileData.firstName || '');
        setLastName(profileData.lastName || '');
        setPhoneNumber(profileData.phoneNumber || '');
        setCargo(profileData.cargo || '');
        setRegional(profileData.regional || '');
        setLocation(profileData.location || '');
        setDocumentoIdentidad(profileData.documentoIdentidad || '');
        setDependencia(profileData.dependencia || '');
        setNombreSuperior(profileData.nombreSuperior || '');
        setCargoSuperior(profileData.cargoSuperior || '');
        setImagePreview(currentUser.photoURL);

        setInitialData({
            ...profileData,
            photoURL: currentUser.photoURL,
        });

      } else {
        router.push('/login');
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [router]);
  
  useEffect(() => {
    if (nombreSuperior) {
        const superior = plantaPersonal.find(p => `${p.nombres} ${p.apellidos}`.trim() === nombreSuperior.trim());
        if (superior) {
          setCargoSuperior(superior.descripcion_cargo || '');
        }
    } else {
        setCargoSuperior('');
    }
  }, [nombreSuperior, plantaPersonal]);


  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };
  
  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSaving(true);
    try {
      let photoURL = user.photoURL;
      if (imageFile) {
        toast({ title: "Subiendo imagen...", description: "Por favor espera." });
        const storageRef = ref(storage, `profile-pictures/${user.uid}/${imageFile.name}`);
        await uploadBytes(storageRef, imageFile);
        photoURL = await getDownloadURL(storageRef);
      }

      const newDisplayName = `${firstName} ${lastName}`.trim();
      
      await updateProfile(user, {
        displayName: newDisplayName,
        photoURL: photoURL,
      });

      const userDocRef = doc(db, "users", user.uid);
      const dataToSave: Partial<UserProfileData> = {
        firstName,
        lastName,
        displayName: newDisplayName,
        photoURL: photoURL || '',
        phoneNumber,
        location,
        cargo,
        regional,
        documentoIdentidad,
        dependencia,
        nombreSuperior,
        cargoSuperior,
        role: initialData.role, // Preserve existing role
      };

      await setDoc(userDocRef, dataToSave, { merge: true });

      toast({
        title: "Perfil Actualizado",
        description: "Tus datos han sido actualizados correctamente.",
      });
      setUser(auth.currentUser); 
      setInitialData({ ...initialData, ...dataToSave });
      setIsEditing(false);
      setImageFile(null);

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
  
  const handleCancel = () => {
    setFirstName(initialData.firstName || '');
    setLastName(initialData.lastName || '');
    setCargo(initialData.cargo || '');
    setRegional(initialData.regional || '');
    setPhoneNumber(initialData.phoneNumber || '');
    setLocation(initialData.location || '');
    setImagePreview(initialData.photoURL || null);
    setDocumentoIdentidad(initialData.documentoIdentidad || '');
    setDependencia(initialData.dependencia || '');
    setNombreSuperior(initialData.nombreSuperior || '');
    setCargoSuperior(initialData.cargoSuperior || '');
    setImageFile(null);
    setIsEditing(false);
  };

  if (loading) {
    return <PerfilLoading />;
  }

  if (!user) {
    return null;
  }
  
  const getDisplayName = () => `${firstName} ${lastName}`.trim();

  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const superiorOptions = plantaPersonal.map(p => ({
    value: `${p.nombres || ''} ${p.apellidos || ''}`.trim(),
    label: `${p.nombres || ''} ${p.apellidos || ''}`.trim(),
  }));

  const isAdmin = userProfile?.role === 'admin';


  return (
    <div className="flex justify-center items-start pt-8">
      <Card className="w-full max-w-4xl">
        <form onSubmit={handleSaveChanges}>
          <CardHeader>
            <CardTitle className="text-xl">Mi Perfil</CardTitle>
            <CardDescription>Gestiona tu información personal y de seguridad.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center space-x-4">
               <div className="relative group">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={imagePreview || undefined} alt={getDisplayName() || 'Avatar'} />
                  <AvatarFallback>
                    {getInitials(getDisplayName())}
                  </AvatarFallback>
                </Avatar>
                {isEditing && (
                  <>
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
                  </>
                )}
              </div>
              <div>
                <h2 className="text-lg font-bold">{getDisplayName() || 'Usuario'}</h2>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>
            
            <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="documentoIdentidad" className="text-xs">Documento de Identidad</Label>
                        <Input id="documentoIdentidad" value={documentoIdentidad} onChange={(e) => setDocumentoIdentidad(e.target.value)} placeholder="Tu documento" disabled={!isEditing}/>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="email" className="text-xs">Correo Electrónico</Label>
                        <Input id="email" type="email" value={user.email || ''} disabled />
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName" className="text-xs">Nombres</Label>
                      <Input id="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} disabled={!isEditing} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName" className="text-xs">Apellidos</Label>
                      <Input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} disabled={!isEditing} />
                    </div>
                </div>
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="cargo" className="text-xs">Cargo</Label>
                      {isAdmin ? (
                        <Select value={cargo} onValueChange={setCargo} disabled={!isEditing}>
                            <SelectTrigger id="cargo">
                                <SelectValue placeholder="Seleccionar cargo..." />
                            </SelectTrigger>
                            <SelectContent>{cargoOptions.map(option => (
                                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                            ))}</SelectContent>
                        </Select>
                       ) : ( <Input id="cargo" value={cargo} readOnly disabled className="bg-muted"/> )}
                    </div>
                    <div className="space-y-2">
                       <Label htmlFor="dependencia" className="text-xs">Gerencia / Dependencia</Label>
                       <Input id="dependencia" value={dependencia} readOnly disabled className="bg-muted" />
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                     <div className="space-y-2">
                        <Label htmlFor="nombreSuperior" className="text-xs">Nombre Superior</Label>
                         <Select value={nombreSuperior} onValueChange={setNombreSuperior} disabled={!isEditing}>
                            <SelectTrigger id="nombreSuperior">
                                <SelectValue placeholder="Seleccionar..." />
                            </SelectTrigger>
                            <SelectContent>
                                 {superiorOptions.map(option => (
                                    <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-2"><Label htmlFor="cargoSuperior" className="text-xs">Cargo Superior</Label><Input id="cargoSuperior" value={cargoSuperior} readOnly className="bg-muted" /></div>
                </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="telefono" className="text-xs">Teléfono</Label>
                  <Input id="telefono" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="Añade tu número de teléfono" disabled={!isEditing}/>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ubicacion" className="text-xs">Localización (Ciudad/Municipio)</Label>
                  <Input id="ubicacion" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Tu dirección" disabled={!isEditing}/>
                </div>
              </div>
               <div className="space-y-2">
                    <Label htmlFor="regional" className="text-xs">Regional</Label>
                    <Select value={regional} onValueChange={setRegional} disabled={!isEditing}>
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
            {!isEditing ? (
              <>
                <Button type="button" variant="outline" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Salir
                </Button>
                <Button type="button" onClick={() => setIsEditing(true)}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Editar Perfil
                </Button>
              </>
            ) : (
              <>
                <Button type="button" variant="outline" onClick={handleCancel} disabled={isSaving}>
                    <X className="mr-2 h-4 w-4" />
                    Cancelar
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Guardar Cambios
                    </>
                  )}
                </Button>
              </>
            )}
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}

export default function PerfilPage() {
    return (
        <AppShell>
            <PerfilPageComponent />
        </AppShell>
    )
}
