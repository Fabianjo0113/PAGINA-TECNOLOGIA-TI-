
"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { useToast } from "@/hooks/use-toast"

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const { toast } = useToast()

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light"
    setTheme(newTheme)
    toast({
      title: newTheme === 'dark' ? "Modo oscuro activado" : "Modo original activado",
    })
  }

  return (
    <div className="flex items-center gap-2">
      <Sun className="h-5 w-5 text-yellow-500" />
      <label className="relative inline-flex items-center cursor-pointer">
        <input 
          type="checkbox" 
          id="theme-toggle" 
          className="sr-only peer" 
          checked={theme === 'dark'}
          onChange={toggleTheme}
        />
        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
      </label>
      <Moon className="h-5 w-5 text-slate-400" />
    </div>
  )
}
