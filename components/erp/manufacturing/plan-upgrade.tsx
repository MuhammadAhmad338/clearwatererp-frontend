import { Card } from "@/components/ui/page";

/** Shown instead of a Pro-only page when the company's plan doesn't include it. */
export function PlanUpgrade({ module, plan = "Pro" }: { module: string; plan?: string }) {
  return (
    <Card>
      <div className="mx-auto max-w-lg py-8 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">{plan} plan</p>
        <h2 className="mt-2 text-xl font-semibold text-slate-900">{module} is part of the {plan} plan</h2>
        <p className="mt-2 text-sm text-slate-600">
          Bills of materials, production orders from raw material to finished goods, and wastage tracking. Contact us to upgrade.
        </p>
      </div>
    </Card>
  );
}
