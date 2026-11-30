import { Suspense } from "react";
import { AppFrame } from "@/components/layout/app-frame";
import { SessionSync } from "@/components/layout/session-sync";
import { SidebarNav, SidebarNavSkeleton } from "@/components/layout/sidebar-nav";
import { SubscriptionBanner } from "@/components/layout/subscription-banner";
import { UserMenu } from "@/components/layout/user-menu";
import { getAppUser, getPublicConfig } from "@/lib/auth";
import { supportContact } from "@/lib/format";

// The frame is static; only the user-dependent pieces stream in behind <Suspense>.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <AppFrame
      sidebar={
        <Suspense fallback={<SidebarNavSkeleton />}>
          <PermittedNav />
        </Suspense>
      }
      topbar={
        <Suspense fallback={<div className="h-10 w-40 animate-pulse rounded-lg bg-slate-100" />}>
          <CurrentUserMenu />
        </Suspense>
      }
      banner={
        <Suspense fallback={null}>
          <CurrentSubscriptionBanner />
        </Suspense>
      }
    >
      {children}
    </AppFrame>
  );
}

async function PermittedNav() {
  const user = await getAppUser();
  return <SidebarNav permissions={user.permissions} features={user.features ?? []} />;
}

async function CurrentUserMenu() {
  const user = await getAppUser();
  return (
    <>
      <SessionSync user={user} />
      <UserMenu fullName={user.fullName} email={user.email} role={user.role} companyName={user.companyName} />
    </>
  );
}

async function CurrentSubscriptionBanner() {
  const [user, config] = await Promise.all([getAppUser(), getPublicConfig()]);
  return (
    <SubscriptionBanner
      status={user.subscriptionStatus}
      daysLeft={user.daysLeft}
      paidUntil={user.paidUntil}
      contact={supportContact(config)}
    />
  );
}
