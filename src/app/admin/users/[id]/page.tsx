
import { getUserProfile } from '@/lib/actions';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Mail, Phone, MapPin, Briefcase, Calendar, Pencil, Building } from 'lucide-react';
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
            <Button variant="outline" asChild className="mb-6">
                <Link href="/admin/users">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Listado de Usuarios
                </Link>
            </Button>
            <Card className="w-full max-w-3xl mx-auto">
                <CardHeader>
                    <div className="flex items-start gap-6">
                        <Avatar className="h-24 w-24 border-2 border-primary">
                            <AvatarImage src={user.photoURL ?? undefined} />
                            <AvatarFallback className="text-3xl">{getInitials(user.displayName)}</AvatarFallback>
                        </Avatar>
                        <div className="pt-2">
                            <CardTitle className="text-3xl">{user.displayName || 'Usuario sin nombre'}</CardTitle>
                            <CardDescription className="text-base text-muted-foreground">{user.email}</CardDescription>
                            {user.cargo && <Badge variant="secondary" className="mt-2">{user.cargo}</Badge>}
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6 text-sm">
                    <div className="flex items-center gap-3">
                        <Phone className="h-5 w-5 text-muted-foreground" />
                        <span>{user.phoneNumber || <span className="text-muted-foreground italic">No especificado</span>}</span>
                    </div>
                     <div className="flex items-center gap-3">
                        <MapPin className="h-5 w-5 text-muted-foreground" />
                        <span>{user.location || <span className="text-muted-foreground italic">No especificado</span>}</span>
                    </div>
                     <div className="flex items-center gap-3">
                        <Building className="h-5 w-5 text-muted-foreground" />
                        <span>{user.regional || <span className="text-muted-foreground italic">No especificado</span>}</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <Briefcase className="h-5 w-5 text-muted-foreground" />
                        <span>{user.cargo || <span className="text-muted-foreground italic">No especificado</span>}</span>
                    </div>
                    <div className="flex items-center gap-3">
                       <Calendar className="h-5 w-5 text-muted-foreground" />
                       <span>Miembro desde {user.createdAt ? format(new Date(user.createdAt), "dd 'de' MMMM, yyyy", { locale: es }) : 'N/A'}</span>
                    </div>
                </CardContent>
                <CardFooter className="pt-6 flex gap-2">
                    <Button asChild>
                       <a href={`mailto:${user.email}`}>
                           <Mail className="mr-2 h-4 w-4" /> Contactar por Correo
                       </a>
                    </Button>
                     <Button asChild variant="outline">
                        <Link href={`/admin/users/${user.id}/edit`}>
                            <Pencil className="mr-2 h-4 w-4" /> Editar Perfil
                        </Link>
                    </Button>
                    <ResetPasswordAdminButton email={user.email} />
                </CardFooter>
            </Card>
        </div>
    );
}
