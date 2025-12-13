"use client";

import { useState, useRef, useEffect } from 'react';
import { Button } from './ui/button';
import { Bot, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, useDragControls } from 'framer-motion';

interface FloatingChatButtonProps {
    onClick: () => void;
}

export function FloatingChatButton({ onClick }: FloatingChatButtonProps) {
    const controls = useDragControls();
    const constraintsRef = useRef(null);

    return (
        <>
            <motion.div ref={constraintsRef} className="fixed inset-0 pointer-events-none z-40" />
            <motion.div
                drag
                dragControls={controls}
                dragConstraints={constraintsRef}
                dragMomentum={false} // Prevents button from being draggable while clicking
                onPointerDown={(e) => controls.start(e)}
                className="fixed bottom-6 right-6 z-50 cursor-grab"
                style={{ touchAction: 'none' }}
            >
                <Button
                    size="icon"
                    className="rounded-full w-16 h-16 bg-primary text-primary-foreground shadow-2xl hover:bg-primary/90 transition-transform hover:scale-110 active:scale-95"
                    onClick={onClick}
                    aria-label="Abrir asistente de IA"
                >
                    <Bot className="h-8 w-8" />
                </Button>
            </motion.div>
        </>
    );
}
