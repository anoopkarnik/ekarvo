"use client";

import React, { useEffect, useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/shadcn/sidebar";
import { useTheme } from "next-themes";
import {
  Activity,
  Building2,
  HomeIcon,
  Settings,
  Timer,
  Users,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { navbarSectionData } from "@workspace/database/constants";
import { useSession } from "@workspace/auth/better-auth/auth-client";
import SidebarUser, { SidebarUserProvider } from "@/blocks/home/SidebarUser";
import { PulseNavigation } from "@/components/pulse/PulseNavigation";
import { WorkspaceSessionRecovery } from "@/components/organizations/WorkspaceSessionRecovery";
import styles from "./AppSidebar.module.css";

export function AppSidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const pulseWorkspace = pathname === "/pulse" || pathname.startsWith("/pulse/");
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";
  const t = useTranslations("nav");
  const tPulse = useTranslations("pulse");
  const tJobs = useTranslations("jobs");

  const { theme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && (theme === "dark" || resolvedTheme === "dark");

  return (
    <SidebarUserProvider>
      <WorkspaceSessionRecovery />
      <Sidebar className={styles.sidebar}>
        <SidebarHeader className={styles.header}>
          <SidebarMenu>
            <SidebarMenuItem>
              <Link
                role="button"
                href="/"
                aria-label={pulseWorkspace ? tPulse("brand") : undefined}
                className={styles.brand}
              >
                {pulseWorkspace ? (
                  <Activity
                    aria-hidden="true"
                    className="size-8 rounded-md bg-[#173e47] p-1.5 text-white"
                  />
                ) : (
                  <img
                    src={isDark ? navbarSectionData.darkLogo : navbarSectionData.logo}
                    alt=""
                    width={32}
                    height={32}
                    className="h-8 w-8 object-contain"
                  />
                )}
                <span className={styles.brandName}>
                  {navbarSectionData.title}
                  {pulseWorkspace && <small>{"Pulse"}</small>}
                </span>
              </Link>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent className={styles.content}>
          {session?.user?.role === "user" && <PulseNavigation />}
          {session?.user?.role === "guest" && (
            <SidebarGroup>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={pathname === "/"}>
                    <Link href="/">
                      <HomeIcon aria-hidden="true" />
                      <span>{t("home")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          )}

          {isAdmin && (
            <SidebarGroup>
              <SidebarGroupLabel>{t("admin")}</SidebarGroupLabel>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    tooltip={tPulse("platform")}
                    isActive={pathname.startsWith("/admin/bpos")}
                  >
                    <Link href="/admin/bpos">
                      <Building2 aria-hidden="true" />
                      <span>{tPulse("platform")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    tooltip={t("manageUsers")}
                    isActive={pathname === "/admin/users"}
                    onClick={() => router.push("/admin/users")}
                  >
                    <Users aria-hidden="true" />
                    <span>{t("userManagement")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    tooltip={tJobs("nav.title")}
                    isActive={pathname === "/admin/jobs"}
                    onClick={() => router.push("/admin/jobs")}
                  >
                    <Timer aria-hidden="true" />
                    <span>{tJobs("nav.title")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    tooltip={t("settings")}
                    isActive={pathname === "/admin/settings"}
                    onClick={() => router.push("/admin/settings")}
                  >
                    <Settings aria-hidden="true" />
                    <span>{t("settings")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          )}
        </SidebarContent>
        <SidebarFooter className={styles.footer}>
          <SidebarUser />
        </SidebarFooter>
      </Sidebar>
    </SidebarUserProvider>
  );
}

export default AppSidebar;
