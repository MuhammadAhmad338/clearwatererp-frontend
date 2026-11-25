import { Suspense } from "react";
import { AppFrame } from "@/components/layout/app-frame";
import { SidebarNav, SidebarNavSkeleton } from "@/components/layout/sidebar-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { getCurrentUser } from "@/lib/auth";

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
    >
      {children}
    </AppFrame>
  );
}

async function PermittedNav() {
  const user = await getCurrentUser();
  return <SidebarNav permissions={user.permissions} />;
}

async function CurrentUserMenu() {
  const { fullName, email, role, companyName } = await getCurrentUser();
  return <UserMenu fullName={fullName} email={email} role={role} companyName={companyName} />;
}
