"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Bell, ChartLine, Dumbbell, HeartPulse, House, Settings, Shield, Utensils } from "lucide-react";
import { ThemeMenu } from "@/components/theme-menu";
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";

const sections = [
  { label: "Overview", icon: House, links: [["Dashboard", "/dashboard"]] },
  { label: "Health", icon: HeartPulse, links: [["My health profile", "/profile"], ["Health estimates", "/nutrition-targets"], ["Medical reports", "/medical-reports"], ["Laboratory results", "/lab-results"]] },
  { label: "Nutrition", icon: Utensils, links: [["Diet planner", "/diet-planner"], ["Food diary", "/food-diary"], ["Food database", "/food-database"], ["Recipes", "/recipes"], ["Grocery lists", "/grocery-list"]] },
  { label: "Fitness and lifestyle", icon: Dumbbell, links: [["Workouts", "/workout-history"], ["Workout planner", "/workout-planner"], ["Water tracker", "/water-tracker"], ["Sleep tracker", "/sleep-tracker"]] },
  { label: "Insights", icon: ChartLine, links: [["Analytics", "/analytics"]] },
  { label: "Management", icon: Settings, links: [["Reminders", "/reminders"], ["Settings", "/settings"]] },
];

function WorkspaceNavigation({ admin }: { admin: boolean }) {
  const path = usePathname();
  const { setOpenMobile } = useSidebar();
  const groups = admin ? [...sections, { label: "Administration", icon: Shield, links: [["Administrator panel", "/admin"]] }] : sections;
  return <Sidebar collapsible="icon">
    <SidebarHeader><Link href="/dashboard" className="flex items-center gap-2 p-2 font-semibold"><Activity className="size-5 shrink-0" aria-hidden /><span className="group-data-[collapsible=icon]:sr-only">HealthTrack</span></Link></SidebarHeader>
    <SidebarContent>
      <nav aria-label="Workspace navigation">
        {groups.map(({ label, icon: Icon, links }) => <SidebarGroup key={label}>
          <SidebarGroupLabel>{label}</SidebarGroupLabel>
          <SidebarMenu>{links.map(([title, href]) => {
            const active = path === href || path.startsWith(href + "/");
            return <SidebarMenuItem key={href}>
              <SidebarMenuButton isActive={active} tooltip={title} render={<Link href={href} aria-current={active ? "page" : undefined} onClick={() => setOpenMobile(false)} />}>
                <Icon aria-hidden /><span>{title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>;
          })}</SidebarMenu>
        </SidebarGroup>)}
      </nav>
    </SidebarContent>
  </Sidebar>;
}

export function WorkspaceShell({ name, admin, signOut, children }: { name: string; admin: boolean; signOut: ReactNode; children: ReactNode }) {
  return <SidebarProvider>
    <WorkspaceNavigation admin={admin} />
    <div className="min-w-0 flex-1 bg-background">
      <header className="sticky top-0 z-20 flex min-h-14 items-center gap-3 border-b bg-background px-4 sm:px-6">
        <SidebarTrigger aria-label="Toggle workspace navigation" />
        <span className="font-semibold">HealthTrack</span>
        <Link href="/reminders" aria-label="Reminders and notifications" className="ml-auto rounded-md p-2 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Bell className="size-5" aria-hidden /></Link>
        <ThemeMenu />
        <details className="relative min-w-0">
          <summary aria-label="Account menu" className="max-w-32 cursor-pointer truncate text-sm font-medium sm:max-w-52">{name}</summary>
          <div className="absolute right-0 top-full mt-3 grid min-w-40 gap-3 rounded-lg border bg-background p-3 shadow-md">
            <Link href="/profile">My health profile</Link>
            <Link href="/settings">Settings</Link>
            {signOut}
          </div>
        </details>
      </header>
      {children}
    </div>
  </SidebarProvider>;
}
