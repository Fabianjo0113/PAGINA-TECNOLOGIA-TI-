
import { getUserProfile } from '@/lib/actions';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Mail, Phone, MapPin, Briefcase, Calendar, Pencil, Building, User as UserIcon, Shield } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { ResetPasswordAdminButton } from '@/components/reset-password-admin-button';

interface UserProfilePageProps {
  params: {
    id: string;
  };
}

const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};

export default async function UserProfilePage({ params }: UserProfilePageProps) {
    const user = await getUserProfile(params.id);

    if (!user) {
        notFound();
    }

    return (
        <div className="w-full">
            <div className="mb-4">
                <Button asChild variant="outline">
                    <Link href="/admin/users">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Listado
                    </Link>
                </Button>
            </div>
            <Card className="w-full max-w-4xl mx-auto">
                <CardHeader>
                    <div className="flex flex-col sm:flex-row items-start gap-6">
                        <Avatar className="h-24 w-24 border-2 border-primary">
                            <AvatarImage src={user.photoURL ?? undefined} />
                            <AvatarFallback className="text-3xl">{getInitials(user.displayName)}</AvatarFallback>
                        </Avatar>
                        <div className="pt-2">
                            <div className="flex flex-wrap items-center gap-2">
                                <CardTitle className="text-3xl">{user.displayName || 'Usuario sin nombre'}</CardTitle>
                                <Badge variant="outline" className="capitalize border-primary text-primary">{user.role || 'usuario'}</Badge>
                            </div>
                            <CardDescription className="text-base text-muted-foreground">{user.email}</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="mt-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                       <div className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                           <UserIcon className="h-5 w-5 text-muted-foreground" />
                           <div className="truncate">
                                <p className="font-semibold text-muted-foreground text-xs">Documento</p>
                                <p className="truncate">{user.documentoIdentidad || <span className="italic">No especificado</span>}</p>
                           </div>
                       </div>
                       <div className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                           <Phone className="h-5 w-5 text-muted-foreground" />
                           <div className="truncate">
                                <p className="font-semibold text-muted-foreground text-xs">Teléfono</p>
                                <p className="truncate">{user.phoneNumber || <span className="italic">No especificado</span>}</p>
                           </div>
                       </div>
                        <div className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                           <Briefcase className="h-5 w-5 text-muted-foreground" />
                           <div className="truncate">
                                <p className="font-semibold text-muted-foreground text-xs">Cargo</p>
                                <p className="truncate">{user.cargo || <span className="italic">No especificado</span>}</p>
                           </div>
                       </div>
                       <div className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                           <Building className="h-5 w-5 text-muted-foreground" />
                           <div className="truncate">
                                <p className="font-semibold text-muted-foreground text-xs">Dependencia</p>
                                <p className="truncate">{user.dependencia || <span className="italic">No especificado</span>}</p>
                           </div>
                       </div>
                       <div className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                           <MapPin className="h-5 w-5 text-muted-foreground" />
                           <div className="truncate">
                                <p className="font-semibold text-muted-foreground text-xs">Ubicación</p>
                                <p className="truncate">{user.location || <span className="italic">No especificado</span>}</p>
                           </div>
                       </div>
                        <div className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                           <Building className="h-5 w-5 text-muted-foreground" />
                           <div className="truncate">
                                <p className="font-semibold text-muted-foreground text-xs">Regional</p>
                                <p className="truncate">{user.regional || <span className="italic">No especificado</span>}</p>
                           </div>
                       </div>
                        <div className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                           <UserIcon className="h-5 w-5 text-muted-foreground" />
                           <div className="truncate">
                                <p className="font-semibold text-muted-foreground text-xs">Superior</p>
                                <p className="truncate">{user.nombreSuperior || <span className="italic">No especificado</span>}</p>
                           </div>
                       </div>
                         <div className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                           <Briefcase className="h-5 w-5 text-muted-foreground" />
                           <div className="truncate">
                                <p className="font-semibold text-muted-foreground text-xs">Cargo Superior</p>
                                <p className="truncate">{user.cargoSuperior || <span className="italic">No especificado</span>}</p>
                           </div>
                       </div>
                    </div>
                    <div className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
                       <Calendar className="h-5 w-5 text-muted-foreground" />
                        <div className="truncate">
                            <p className="font-semibold text-muted-foreground text-xs">Miembro desde</p>
                            <p>{user.createdAt ? format(new Date(user.createdAt as string), "dd 'de' MMMM, yyyy", { locale: es }) : 'N/A'}</p>
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="pt-6 flex flex-wrap gap-2">
                    <Button asChild>
                       <a href={`mailto:${user.email}`}>
                           <Mail className="mr-2 h-4 w-4" /> Contactar
                       </a>
                    </Button>
                     <Button asChild variant="outline">
                        <Link href={`/admin/users/${user.id}/edit`}>
                            <Pencil className="mr-2 h-4 w-4" /> Editar Perfil y Rol
                        </Link>
                    </Button>
                    <ResetPasswordAdminButton email={user.email} />
                </CardFooter>
            </Card>
        </div>
    );
}
