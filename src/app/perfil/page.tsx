"use client";

import { useState, useEffect, useRef } from 'react';
import { onAuthStateChanged, updateProfile, type User } from 'firebase/auth';
import { auth, db, storage } from '@/lib/firebase'; // Import storage
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'; // Import storage functions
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
  const [location, setLocation] = useState('Obteniendo ubicación...');
  const [coordinates, setCoordinates] = useState('Obteniendo coordenadas...');

  // New state for image handling
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        
        const name = currentUser.displayName || '';
        const nameParts = name.split(' ').filter(part => part); // Filter out empty strings from multiple spaces
        let initialFirstName = '';
        let initialLastName = '';

        if (nameParts.length <= 1) {
          initialFirstName = name;
        } else if (nameParts.length === 2) {
          // Assume "First Last"
          initialFirstName = nameParts[0];
          initialLastName = nameParts[1];
        } else if (nameParts.length === 3) {
          // Assume "First Middle Last" -> "First" "Middle Last"
          initialFirstName = nameParts[0];
          initialLastName = nameParts.slice(1).join(' ');
        } else { // 4 or more parts, assume "First First Last Last"
          initialFirstName = nameParts.slice(0, 2).join(' ');
          initialLastName = nameParts.slice(2).join(' ');
        }
        
        setFirstName(initialFirstName);
        setLastName(initialLastName);
        setImagePreview(currentUser.photoURL); // Set initial preview
        
        // Fetch additional user data from Firestore
        try {
            const userDocRef = doc(db, 'users', currentUser.uid);
            const userDocSnap = await getDoc(userDocRef);
            if (userDocSnap.exists()) {
                const userData = userDocSnap.data();
                setPhoneNumber(userData.phoneNumber || '');
                setCargo(userData.cargo || '');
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

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setCoordinates(`Lat: ${latitude.toFixed(4)}, Lon: ${longitude.toFixed(4)}`);
          try {
            // Using Nominatim for reverse geocoding (OpenStreetMap)
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`);
            if (!response.ok) {
              throw new Error('El servicio de geocodificación no está disponible.');
            }
            const data = await response.json();
            setLocation(data.display_name || 'Ubicación desconocida');
          } catch (error) {
            console.error("Error fetching reverse geocoding data:", error);
            setLocation("No se pudo obtener la dirección.");
          }
        },
        (error) => {
          console.error("Geolocation error:", error);
          let locationError = "Error desconocido al obtener la ubicación.";
          switch(error.code) {
            case error.PERMISSION_DENIED:
              locationError = "Permiso de ubicación denegado.";
              break;
            case error.POSITION_UNAVAILABLE:
              locationError = "Información de ubicación no disponible.";
              break;
            case error.TIMEOUT:
              locationError = "Se agotó el tiempo para obtener la ubicación.";
              break;
          }
          setLocation(locationError);
          setCoordinates("No disponible");
        }
      );
    } else {
      setLocation("La geolocalización no es compatible con este navegador.");
      setCoordinates("No disponible");
    }
  }, []);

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
      // Upload new image if selected
      if (imageFile) {
        toast({ title: "Subiendo imagen...", description: "Por favor espera." });
        const storageRef = ref(storage, `profile-pictures/${user.uid}/${imageFile.name}`);
        await uploadBytes(storageRef, imageFile);
        photoURL = await getDownloadURL(storageRef);
      }

      const newDisplayName = `${firstName} ${lastName}`.trim();
      
      // Update profile in Firebase Auth
      await updateProfile(user, {
        displayName: newDisplayName,
        photoURL: photoURL,
      });

      // Update phone number and cargo in Firestore
      const userDocRef = doc(db, "users", user.uid);
      await setDoc(userDocRef, { phoneNumber: phoneNumber, cargo: cargo }, { merge: true });

      toast({
        title: "Perfil Actualizado",
        description: "Tus datos han sido actualizados correctamente.",
      });
      // Optionally update user state to reflect changes immediately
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
      setImageFile(null); // Reset file state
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="ubicacion">Ubicación</Label>
                  <Input id="ubicacion" value={location} placeholder="Obteniendo ubicación..." disabled />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="coordenadas">Coordenadas</Label>
                  <Input id="coordenadas" value={coordinates} placeholder="Obteniendo coordenadas..." disabled />
                </div>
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
