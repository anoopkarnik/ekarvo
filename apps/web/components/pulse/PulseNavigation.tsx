"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ArrowLeftRight,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CalendarMinus,
  CalendarRange,
  ChartLine,
  ChartNoAxesColumnIncreasing,
  ClipboardList,
  Database,
  FlaskConical,
  GraduationCap,
  LayoutGrid,
  ListChecks,
  Network,
  PanelsTopLeft,
  Repeat2,
  Settings,
  ShieldCheck,
  SlidersVertical,
  Upload,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@workspace/ui/components/shadcn/sidebar";
import {
  pulseRolePages,
  pulseAdminSections,
  resolvePulseAccount,
  resolvePulsePage,
  selectedAdminSection,
  type PulseAdminSection,
  type PulsePage,
} from "@/lib/pulse/navigation";
import styles from "@/components/home/AppSidebar.module.css";
import { usePulseWorkspace } from "./usePulseWorkspace";
import { usePulseText } from "./ui";

const navigationIcons: Record<PulsePage | PulseAdminSection, LucideIcon> = {
  portfolio: LayoutGrid,
  forecast: CalendarRange,
  "pipeline-starts": ChartNoAxesColumnIncreasing,
  "contract-margin": ChartLine,
  "portfolio-economics": ChartLine,
  "quality-coverage": ShieldCheck,
  "capability-radar": GraduationCap,
  "work-redesign": Repeat2,
  "decision-lab": FlaskConical,
  "decision-history": SlidersVertical,
  "data-foundation": Database,
  "workspace-settings": Settings,
  "operating-model": SlidersVertical,
  "enterprise-dataset": PanelsTopLeft,
  "operations-desk": LayoutGrid,
  "capacity-planning": CalendarRange,
  "work-coaching": ClipboardList,
  "whole-day-allocations": CalendarDays,
  "work-queues": PanelsTopLeft,
  "leave-availability": CalendarMinus,
  "team-performance": ChartNoAxesColumnIncreasing,
  "quality-coaching": ShieldCheck,
  "onboarding-tracker": ChartNoAxesColumnIncreasing,
  "skills-readiness": GraduationCap,
  "recovery-options": FlaskConical,
  "team-day-board": CalendarDays,
  "queue-assignments": ListChecks,
  "qa-desk": ShieldCheck,
  "forecast-review": ChartNoAxesColumnIncreasing,
  "team-requests": SlidersVertical,
  "my-day": CalendarDays,
  "assigned-work": ClipboardList,
  "my-quality": ShieldCheck,
  "my-development": GraduationCap,
  "my-requests": SlidersVertical,
  members: Users,
  clients: Building2,
  structure: Network,
  imports: Upload,
  mapping: ArrowLeftRight,
};
const rolePresentation = {
  COO_EXECUTIVE: { purpose: "rolePurposeLeadership", icon: LayoutGrid },
  OPS_MANAGER: { purpose: "rolePurposeOperations", icon: BriefcaseBusiness },
  TEAM_LEAD: { purpose: "rolePurposeSenior", icon: Users },
  OPERATOR: { purpose: "rolePurposeOperator", icon: UserRound },
} as const;
export function PulseNavigation() {
  const { organization } = usePulseWorkspace();
  const t = usePulseText(),
    pathname = usePathname(),
    params = useSearchParams();
  const { setOpenMobile } = useSidebar();
  if (!organization || organization.suspended) return null;
  const admin = organization.isItAdmin;
  const { account } = resolvePulseAccount(
    organization.accounts,
    params.get("account"),
  );
  if (!admin && !account) return null;
  const sections = admin ? pulseAdminSections : pulseRolePages[account!.role];
  const selected = admin
    ? selectedAdminSection(params.get("tab"))
    : resolvePulsePage(account!.role, params.get("page"), params.get("suite"));
  const target = admin ? "/pulse/admin" : "/pulse";
  const RoleIcon = account && rolePresentation[account.role].icon;
  return (
    <nav aria-label={t("navigation")}>
      {!admin && account && RoleIcon && (
        <div className={styles.identity}>
          <span className={styles.identityBadge}>
            <RoleIcon aria-hidden="true" size={16} strokeWidth={1.6} />
          </span>
          <div className="min-w-0">
            <p className={styles.roleName}>{t(account.role)}</p>
            <p className={styles.roleDetail}>
              {account.workerName || t(rolePresentation[account.role].purpose)}
            </p>
          </div>
        </div>
      )}
      <SidebarGroup>
        <SidebarGroupLabel>
          {t(admin ? "admin" : "workspace")}
        </SidebarGroupLabel>
        <SidebarMenu>
          {sections.map((section) => {
            const Icon = navigationIcons[section];
            const active = pathname === target && section === selected;
            const next = new URLSearchParams();
            next.set(admin ? "tab" : "page", section);
            if (!admin)
              for (const key of ["account", "date", "from", "through"]) {
                const value = params.get(key);
                if (value) next.set(key, value);
              }
            const label = t(admin ? section : `pages.${section}`);
            return (
              <SidebarMenuItem key={section}>
                <SidebarMenuButton
                  asChild
                  isActive={active}
                  tooltip={label}
                  onClick={() => setOpenMobile(false)}
                >
                  <Link
                    href={`${target}?${next}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroup>
    </nav>
  );
}
