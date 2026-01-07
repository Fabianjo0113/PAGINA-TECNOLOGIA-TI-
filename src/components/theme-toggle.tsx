
"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"
import {
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import { useLanguage } from "@/context/language-context"

export function ThemeToggle() {
  const { setTheme } = useTheme()
  const { t } = useLanguage();

  return (
    <>
      <DropdownMenuItem onClick={() => setTheme("light")}>
        {t('light')}
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => setTheme("dark")}>
        {t('dark')}
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => setTheme("system")}>
        {t('system')}
      </DropdownMenuItem>
    </>
  )
}
