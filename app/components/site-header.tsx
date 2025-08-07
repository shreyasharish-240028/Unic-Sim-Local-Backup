'use client'

import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuList,
} from "@/components/ui/navigation-menu"
import { Button } from "@/components/ui/button"
import { Sun, Moon } from "lucide-react"
import { useTheme } from "next-themes"
import { useEffect, useState } from "react"
import Link from 'next/link'

export function SiteHeader() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // To render theme based content
  useEffect(() => {
    setMounted(true)
    setTheme("light") //FIXED LIGHT MODE REMOVE FOR DARK MODE
  }, [])

  return (
    <header className="border-b sticky top-0 z-50 bg-background">
        <div className="container flex h-16 items-center justify-between">
            <NavigationMenu>
            <NavigationMenuList>
                <NavigationMenuItem>
                <Link href="/" className="text-lg font-semibold p-6">Unic-Simulator</Link>
                </NavigationMenuItem>
            </NavigationMenuList>
            </NavigationMenu>     

{/* DARK MODE TOGGLE */}
            {/* {mounted && (
                <Button
                variant="ghost"
                size="icon"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                aria-label="Toggle theme"
                >
                {theme === "dark" ? (
                    <Sun className="h-5 w-5" />
                ) : (
                    <Moon className="h-5 w-5" />
                )}
                </Button>
            )} */}
            </div>
    </header>

  )
}
