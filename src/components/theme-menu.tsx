"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const choices = [["light", "Light", Sun], ["dark", "Dark", Moon], ["system", "System", Monitor]] as const;

export function ThemeMenu() {
  const { theme, setTheme } = useTheme();
  const Icon = choices.find(([value]) => value === theme)?.[2] ?? Monitor;
  return <DropdownMenu>
    <DropdownMenuTrigger aria-label="Choose theme" className="rounded-md p-2 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Icon className="size-5" aria-hidden /></DropdownMenuTrigger>
    <DropdownMenuContent align="end">{choices.map(([value, label, ChoiceIcon]) => <DropdownMenuItem key={value} onClick={() => setTheme(value)}><ChoiceIcon aria-hidden />{label}{theme === value ? " (selected)" : ""}</DropdownMenuItem>)}</DropdownMenuContent>
  </DropdownMenu>;
}
