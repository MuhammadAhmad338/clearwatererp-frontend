import { BoxIcon, ShieldIcon, UsersIcon } from "@/components/icons";
import { LogoMark } from "@/components/logo";

const features = [
  { icon: BoxIcon, title: "Inventory & warehouses", text: "Track stock levels, adjustments and transfers in real time." },
  { icon: UsersIcon, title: "Customers & suppliers", text: "Ledgers, balances and payments in one place." },
  { icon: ShieldIcon, title: "Roles & permissions", text: "Give every teammate exactly the access they need." },
];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-brand-950 p-12 text-white lg:flex lg:flex-col">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_40rem_at_-10%_-10%,--theme(--color-brand-600/45%),transparent),radial-gradient(40rem_30rem_at_110%_110%,--theme(--color-brand-500/30%),transparent)]"
        />
        <div className="relative flex items-center gap-2.5">
          <LogoMark className="size-10 rounded-[10px] ring-1 ring-white/20" />
          <span className="text-lg font-semibold tracking-tight">ClearwaterERP</span>
        </div>

        <div className="relative my-auto max-w-md">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">
            Run your whole business from one clear view.
          </h2>
          <p className="mt-4 text-brand-100/80">
            Stock, sales, purchasing and your team — organised, permissioned and always up to date.
          </p>
          <ul className="mt-10 space-y-6">
            {features.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
                  <Icon className="size-5 text-brand-200" />
                </span>
                <div>
                  <p className="font-medium">{title}</p>
                  <p className="text-sm text-brand-100/70">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-brand-100/50">© ClearwaterERP</p>
      </aside>

      <main className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <LogoMark className="size-9" />
            <span className="text-lg font-semibold tracking-tight">ClearwaterERP</span>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
