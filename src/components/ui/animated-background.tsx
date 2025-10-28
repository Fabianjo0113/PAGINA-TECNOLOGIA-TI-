"use client";

import { cn } from "@/lib/utils";

export function AnimatedBackground() {
  return (
    <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
      <div className="w-[200%] h-[200%] absolute top-[-50%] left-[-50%] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.3),rgba(255,255,255,0))] animate-gradient-move"></div>
    </div>
  );
}
    