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

export function SiteHeader() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // To render theme based content
  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <header className="border-b sticky top-0 z-50 bg-background">
        <div className="container flex h-16 items-center justify-between">
            <NavigationMenu>
            <NavigationMenuList>
                <NavigationMenuItem>
                <a href="/" className="text-lg font-semibold p-6">Unic-Simulator</a>
                </NavigationMenuItem>
            </NavigationMenuList>
            </NavigationMenu>

            {/* Right side: Sign Up + Theme Toggle */}
            {/* <div className="flex items-center gap-4">

            <Button className="w-24 bg-transparent hover:bg-transparent text-black dark:text-white border border-transparent 
                              hover:border-black dark:hover:border-white transition-colors duration-100">
                <a href="/signup">Sign up</a>
            </Button>

            <Button className="w-24 bg-transparent hover:bg-transparent text-black dark:text-white border border-black dark:border-white 
                              hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors duration-100">
                <a href="/login">Login</a>
            </Button> */}

            {mounted && (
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
            )}
            </div>
        {/* </div> */}
    </header>

  )
}
