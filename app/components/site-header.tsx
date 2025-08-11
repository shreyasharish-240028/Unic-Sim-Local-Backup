'use client'

import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuList,
} from "@/components/ui/navigation-menu"
import { useTheme } from "next-themes"
import { useEffect } from "react"
import Link from 'next/link'

export function SiteHeader() {
  const { setTheme } = useTheme()

  // To render theme based content
  useEffect(() => {
    setTheme("light") //FIXED LIGHT MODE REMOVE FOR DARK MODE
  }, [setTheme])

  return (
    <header className="border-b sticky top-0 z-50 bg-background">
        <div className="container flex h-16 items-center justify-between">
            <NavigationMenu>
            <NavigationMenuList>
                <NavigationMenuItem>
                <Link href="/" className="text-2xl font-bold tracking-wide p-6">Unic Simulator</Link>
                </NavigationMenuItem>
            </NavigationMenuList>
            </NavigationMenu>     
            </div>
    </header>

  )
}
