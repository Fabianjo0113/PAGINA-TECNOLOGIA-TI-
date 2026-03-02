
"use client";

import { LogOut } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import Image from 'next/image';
import { useLanguage } from '@/context/language-context';

export function PendingApprovalPage() {
    const { logout, user } = useAuth();
    const { t } = useLanguage();

    return (
        <div className="flex items-center justify-center min-h-screen bg-muted/40 p-4">
            <Card className="w-full max-w-md text-center shadow-lg border-primary/20">
                <CardHeader className="p-8">
                    <div className="mx-auto bg-primary/10 rounded-full p-4 w-fit mb-4 border-2 border-primary/20">
                         <Image 
                            src="https://i.ibb.co/7ty1K4HP/Logo-Gerencia-de-TI-Cuadrado.png" 
                            alt="Logo Gerencia de TI" 
                            width={80} 
                            height={80} 
                        />
                    </div>
                    <CardTitle className="text-2xl font-bold text-primary">{t('pending_approval_title')}</CardTitle>
                    <CardDescription className="text-muted-foreground pt-1">
                        {t('pending_approval_greeting', user?.displayName || 'usuario')}
                    </CardDescription>
                </CardHeader>
                <CardContent className="px-8">
                    <p className="text-sm">
                        {t('pending_approval_message')}
                    </p>
                </CardContent>
                <CardFooter className="p-8">
                    <Button variant="outline" onClick={logout} className="w-full">
                        <LogOut className="mr-2 h-4 w-4" />
                        {t('logout_button')}
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
