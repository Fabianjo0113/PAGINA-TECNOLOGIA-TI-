
"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { sendPasswordResetLink } from '@/app/actions';
import { KeyRound, Loader2 } from 'lucide-react';

interface ResetPasswordAdminButtonProps {
    email: string;
}

export function ResetPasswordAdminButton({ email }: ResetPasswordAdminButtonProps) {
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    const handleReset = async () => {
        setIsLoading(true);
        const result = await sendPasswordResetLink(email);
        setIsLoading(false);
        
        toast({
            title: "Solicitud de Restablecimiento Enviada",
            description: result.message,
        });
    };

    return (
        <Button variant="outline" onClick={handleReset} disabled={isLoading}>
            {isLoading ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Enviando...
                </>
            ) : (
                <>
                    <KeyRound className="mr-2 h-4 w-4" />
                    Restablecer Contraseña
                </>
            )}
        </Button>
    );
}
