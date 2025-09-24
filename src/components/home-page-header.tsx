
"use client";

import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ChevronDown, Search, LogOut, FileText, Package, Truck, ShoppingCart } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast";
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';

export function HomePageHeader() {
    const pathname = usePathname();
    const router = useRouter();
    const { toast } = useToast();

    const handleLogout = async () => {
        await signOut(auth);
        toast({ title: "Sesión Cerrada", description: "Has cerrado sesión exitosamente." });
        router.push('/login');
    };


    return (
        <header className="bg-white/80 backdrop-blur-sm sticky top-0 z-40 w-full border-b">
            <div className="container mx-auto flex h-20 items-center justify-between px-4 gap-4">
                <div className="flex items-center gap-6">
                    <Link href="/">
                        <Image src="https://i.ibb.co/VWKHwtkh/logo-mutualser.png" alt="Mutualser Logo" width={140} height={40} className="object-contain" />
                    </Link>
                </div>
                
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon">
                        <Search className="h-5 w-5" />
                    </Button>
                    <Button asChild size="icon" variant="ghost" onClick={handleLogout}>
                         <LogOut className="h-5 w-5" />
                    </Button>
                </div>
            </div>
        </header>
    );
}
