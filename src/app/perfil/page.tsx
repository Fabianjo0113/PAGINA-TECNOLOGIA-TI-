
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
import { Loader2, Save, Camera } from 'lucide-react';
import PerfilLoading from './loading';
import { useToast } from "@/hooks/use-toast";

export default function PerfilPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [cargo, setCargo] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [location, setLocation] = useState('');
  
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        
        const name = currentUser.displayName || '';
        const nameParts = name.split(' ').filter(part => part);
        let initialFirstName = '';
        let initialLastName = '';

        if (nameParts.length <= 1) {
          initialFirstName = name;
        } else if (nameParts.length === 2) {
          initialFirstName = nameParts[0];
          initialLastName = nameParts[1];
        } else if (nameParts.length === 3) {
          initialFirstName = nameParts[0];
          initialLastName = nameParts.slice(1).join(' ');
        } else {
          initialFirstName = nameParts.slice(0, 2).join(' ');
          initialLastName = nameParts.slice(2).join(' ');
        }
        
        setFirstName(initialFirstName);
        setLastName(initialLastName);
        setImagePreview(currentUser.photoURL);
        
        try {
            const userDocRef = doc(db, 'users', currentUser.uid);
            const userDocSnap = await getDoc(userDocRef);
            if (userDocSnap.exists()) {
                const userData = userDocSnap.data();
                setPhoneNumber(userData.phoneNumber || '');
                setCargo(userData.cargo || '');
                setLocation(userData.location || '');
            } else {
                setPhoneNumber(currentUser.phoneNumber || '');
            }
        } catch (error) {
            console.error("Error fetching user profile data:", error);
            setPhoneNumber(currentUser.phoneNumber || '');
        }
      } else {
        router.push('/login');
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [router]);
  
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
      await setDoc(userDocRef, { 
        phoneNumber, 
        cargo,
        location,
      }, { merge: true });

      toast({
        title: "Perfil Actualizado",
        description: "Tus datos han sido actualizados correctamente.",
      });
      setUser(auth.currentUser);

    } catch (error: any) {
      console.error("Error updating profile: ", error);
      toast({
        title: "Error",
        description: "No se pudo actualizar el perfil. " + error.message,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
      setImageFile(null);
    }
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

  return (
    <div className="flex justify-center items-start pt-8">
      <Card className="w-full max-w-2xl">
        <form onSubmit={handleSaveChanges}>
          <CardHeader>
            <CardTitle>Mi Perfil</CardTitle>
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
                <h2 className="text-xl font-bold">{getDisplayName() || 'Usuario'}</h2>
                <p className="text-sm text-muted-foreground">{user.email}</p>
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
                        <Input id="cargo" value={cargo} onChange={(e) => setCargo(e.target.value)} placeholder="Tu cargo en la empresa"/>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="email">Correo Electrónico</Label>
                        <Input id="email" type="email" value={user.email || ''} disabled />
                    </div>
                </div>
              <div className="space-y-2">
                <Label htmlFor="telefono">Teléfono</Label>
                <Input id="telefono" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="Añade tu número de teléfono"/>
              </div>
              <div className="space-y-2">
                <Label htmlFor="ubicacion">Ubicación</Label>
                <Input id="ubicacion" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Tu dirección" />
              </div>

            </div>
          </CardContent>
          <CardFooter className="flex justify-end pt-4">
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
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
