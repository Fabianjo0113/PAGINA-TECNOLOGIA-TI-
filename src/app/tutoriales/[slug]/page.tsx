
"use client";

import 'react-quill/dist/quill.snow.css';
import React, { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TutorialSchema, type TutorialData } from '@/lib/schema';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, ArrowLeft, Edit } from 'lucide-react';
import { useRouter, useParams, notFound } from 'next/navigation';
import { getTutorialBySlug, saveTutorial, getUserProfile } from '@/lib/actions';
import { PageHeader } from '@/components/page-header';
import Link from 'next/link';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/use-auth';
import { QuillEditor } from '@/components/quill-editor';
import { Label } from '@/components/ui/label';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';


export default function TutorialPage() {
    const { toast } = useToast();
    const router = useRouter();
    const params = useParams<{ slug: string }>();
    const [tutorial, setTutorial] = useState<(TutorialData & { id: string }) | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isDataLoading, setIsDataLoading] = useState(true);
    const [isEditMode, setIsEditMode] = useState(false);
    const { user } = useAuth();
    const [isAdmin, setIsAdmin] = useState(false);

    useEffect(() => {
        const checkAdmin = async () => {
            if (user) {
                const profile = await getUserProfile(user.uid);
                setIsAdmin(profile?.role === 'admin');
            }
        };
        checkAdmin();
    }, [user]);

    useEffect(() => {
        async function fetchTutorial() {
            if (!params.slug) return;
            setIsDataLoading(true);
            const data = await getTutorialBySlug(params.slug as string);
            if (!data) {
                notFound();
                return;
            }
            setTutorial(data);
            setIsDataLoading(false);
        }
        fetchTutorial();
    }, [params.slug]);

    if (isDataLoading) {
        return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    if (!tutorial) {
        return null;
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader title={tutorial.title} description={tutorial.description} />
             <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                    {isAdmin && (
                        <div className="flex items-center space-x-2">
                            <Switch id="edit-mode" checked={isEditMode} onCheckedChange={setIsEditMode} />
                            <Label htmlFor="edit-mode">Modo Edición</Label>
                        </div>
                    )}
                </div>
                <Button asChild variant="outline"><Link href="/tutoriales"><ArrowLeft className="mr-2 h-4 w-4" /> Volver</Link></Button>
            </div>

            <div className="space-y-8">
                {tutorial.steps.map((step, index) => (
                    <Card key={index} className="overflow-hidden">
                      <CardContent className="p-0">
                        <div className="flex flex-col md:flex-row items-stretch">
                            <div className="w-full md:w-2/5 relative aspect-video md:aspect-auto">
                                <Image
                                    src={step.imageSrc || 'https://placehold.co/800x500.png'}
                                    alt={step.title}
                                    fill
                                    className="object-cover"
                                />
                            </div>
                            <div className="flex-1 p-6 space-y-3">
                                <div className="flex items-center gap-4">
                                     <div className="flex-shrink-0 bg-primary text-primary-foreground rounded-full h-8 w-8 flex items-center justify-center font-bold">
                                        {index + 1}
                                    </div>
                                    <h3 className="text-xl font-semibold">{step.title}</h3>
                                </div>
                                <div className="prose prose-sm dark:prose-invert max-w-none text-muted-foreground" dangerouslySetInnerHTML={{ __html: step.content }} />
                            </div>
                        </div>
                      </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}

