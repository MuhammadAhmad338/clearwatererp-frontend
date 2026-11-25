"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BoxIcon, BuildingIcon, HomeIcon, ShieldIcon, TruckIcon, UserCogIcon, UsersIcon } from "@/components/icons";
import { visibleSections, type NavItem } from "@/lib/nav";

const icons: Record<NavItem["icon"], typeof HomeIcon> = {
  home: HomeIcon,
  box: BoxIcon,
  users: UsersIcon,
  truck: TruckIcon,
  userCog: UserCogIcon,
  shield: ShieldIcon,
  building: BuildingIcon,
};

export function SidebarNav({ permissions }: { permissions: string[] }) {
  const pathname = usePathname();

  return (
    <nav className="space-y-6 pt-2">
      {visibleSections(permissions).map((section, i) => (
        <div key={section.title ?? i}>
          {section.title && (
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{section.title}</p>
          )}
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = icons[item.icon];
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              const base = "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition";

              if (item.soon) {
                return (
                  <li key={item.href}>
                    <span className={`${base} cursor-not-allowed text-slate-400`} title="Coming soon">
                      <Icon className="size-[18px]" />
                      <span className="flex-1">{item.label}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-400">
                        Soon
                      </span>
                    </span>
                  </li>
                );
              }

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`${base} ${
                      active ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon className={`size-[18px] ${active ? "text-brand-600" : "text-slate-400 group-hover:text-slate-500"}`} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function SidebarNavSkeleton() {
  return (
    <div className="space-y-2 pt-2" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="h-9 animate-pulse rounded-lg bg-slate-100" />
      ))}
    </div>
  );
}
