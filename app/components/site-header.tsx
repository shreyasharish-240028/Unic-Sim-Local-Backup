'use client'

import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuList,
} from "@/components/ui/navigation-menu"
import { useTheme } from "next-themes"
import { useEffect } from "react"
import Link from 'next/link'

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"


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

            {/* TESTING SHORTCUTS */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="px-4 py-2 rounded-md bg-teal-300 hover:bg-teal-500 transition cursor-pointer">
                  Shortcuts
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="bottom" align="end" className="w-40">
                <DropdownMenuItem>
                  <Link href="/survey" className="block w-ful px-2 py-1.5">Survey</Link>
                </DropdownMenuItem>
                                <DropdownMenuItem>
                  <Link href="/risk-aversion-intro" className="block w-ful px-2 py-1.5">Tests</Link>
                </DropdownMenuItem>
                                <DropdownMenuItem>
                  <Link href="/video-quiz1" className="block w-ful px-2 py-1.5">Videos</Link>
                </DropdownMenuItem>
                                <DropdownMenuItem>
                  <Link href="/sandbox" className="block w-ful px-2 py-1.5">Sandbox</Link>
                </DropdownMenuItem>
                                <DropdownMenuItem>
                  <Link href="/experiment/intro" className="block w-ful px-2 py-1.5">Experiment</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            </div>
    </header>

  )
}
