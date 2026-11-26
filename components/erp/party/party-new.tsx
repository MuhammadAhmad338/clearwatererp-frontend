import { saveParty } from "@/app/actions/erp";
import { ActionForm } from "@/components/ui/action-form";
import { Card, NoAccess } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import type { PartyConfig } from "@/lib/party";
import { can, writeAccess } from "@/lib/permissions";
import { PartyFields } from "./party-fields";

export async function PartyNew({ cfg }: { cfg: PartyConfig }) {
  const user = await getAppUser();
  if (!can(user, cfg.view)) return <NoAccess what={cfg.plural.toLowerCase()} />;
  const write = writeAccess(user, cfg.manage);
  return (
    <Card>
      {!write.allowed && <p className="mb-5 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">{write.reason}</p>}
      <ActionForm action={saveParty} submitLabel={`Create ${cfg.singular.toLowerCase()}`} disabled={!write.allowed}>
        <PartyFields cfg={cfg} />
      </ActionForm>
    </Card>
  );
}
