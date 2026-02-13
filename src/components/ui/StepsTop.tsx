"use client"

import { cn } from "@/lib/utils"
import { Check } from "lucide-react"

interface StepsTopProps {
  paso: number
  setPaso?: (paso: number) => void
}

export default function StepsTop({ paso, setPaso }: StepsTopProps) {
  const steps = [
    { n: 1, t: 'Identificación', s: 'Usuario & caso' },
    { n: 2, t: 'Equipo', s: 'Placa & periféricos' },
    { n: 3, t: 'Firmas & cierre', s: 'PDF + QR' },
  ];

  const handleStepClick = (stepNumber: number) => {
    // Allow navigation back to previous, completed steps
    if (setPaso && stepNumber < paso) {
      setPaso(stepNumber);
    }
  }

  return (
    <nav className="flex gap-2 justify-between bg-card border border-border rounded-xl px-3 py-2 my-4">
      {steps.map((x) => (
        <div 
          key={x.n} 
          className={cn(
            "flex-1 flex items-center gap-2 px-2 py-2 rounded-lg transition-all",
            setPaso && x.n < paso && "cursor-pointer hover:bg-muted",
            paso === x.n ? 'ring-2 ring-primary ring-offset-2 ring-offset-card' : ''
          )}
          onClick={() => handleStepClick(x.n)}
        >
          <div className={cn(
            "w-7 h-7 grid place-items-center border-2 rounded-full font-bold transition-all", 
            paso > x.n 
              ? "bg-green-500 border-green-500 text-white" 
              : paso === x.n
              ? "bg-primary border-primary text-primary-foreground"
              : "bg-muted border-border text-muted-foreground"
          )}>
            {paso > x.n ? <Check className="h-4 w-4" /> : x.n}
          </div>
          <div className="leading-tight">
            <b className="text-[13px] text-foreground">{x.t}</b>
            <small className="block text-xs text-muted-foreground">{x.s}</small>
          </div>
        </div>
      ))}
    </nav>
  )
}
