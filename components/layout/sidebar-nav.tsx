"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BoxIcon,
  BuildingIcon,
  ChartIcon,
  ChequeIcon,
  IdCardIcon,
  RawMaterialIcon,
  ClipboardIcon,
  FactoryIcon,
  ListIcon,
  ReceiptIcon,
  UndoIcon,
  HistoryIcon,
  HomeIcon,
  LayersIcon,
  ShieldIcon,
  TagIcon,
  TruckIcon,
  UserCogIcon,
  UsersIcon,
  WalletIcon,
} from "@/components/icons";
import { activeHref, visibleSections, type NavItem } from "@/lib/nav";

const icons: Record<NavItem["icon"], typeof HomeIcon> = {
  home: HomeIcon,
  box: BoxIcon,
  users: UsersIcon,
  truck: TruckIcon,
  userCog: UserCogIcon,
  shield: ShieldIcon,
  building: BuildingIcon,
  layers: LayersIcon,
  history: HistoryIcon,
  tag: TagIcon,
  wallet: WalletIcon,
  clipboard: ClipboardIcon,
  receipt: ReceiptIcon,
  undo: UndoIcon,
  factory: FactoryIcon,
  list: ListIcon,
  chart: ChartIcon,
  cheque: ChequeIcon,
  idCard: IdCardIcon,
  raw: RawMaterialIcon,
};

export function SidebarNav({ permissions, features }: { permissions: string[]; features: string[] }) {
  const pathname = usePathname();
  const sections = visibleSections(permissions, features);
  const current = activeHref(pathname, sections);

  return (
    <nav className="space-y-6 pt-2">
      {sections.map((section, i) => (
        <div key={section.title ?? i}>
          {section.title && (
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{section.title}</p>
          )}
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = icons[item.icon];
              const active = item.href === current;
              const base = "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition";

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
