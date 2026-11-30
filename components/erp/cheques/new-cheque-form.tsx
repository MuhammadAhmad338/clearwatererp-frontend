"use client";

import Link from "next/link";
import { createCheque } from "@/app/actions/cheques";
import { ActionForm } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button-class";
import { ChequeFields, type ChequeInitial, type PartyOption } from "./cheque-fields";

export function NewChequeForm({
  customers,
  suppliers,
  initial,
  today,
  disabled,
}: {
  customers: PartyOption[] | null;
  suppliers: PartyOption[] | null;
  initial: ChequeInitial;
  today: string;
  disabled?: boolean;
}) {
  return (
    <ActionForm
      action={createCheque}
      submitLabel="Record cheque"
      disabled={disabled}
      footer={
        <Link href="/cheques" className={buttonClass("secondary")}>
          Cancel
        </Link>
      }
    >
      <ChequeFields customers={customers} suppliers={suppliers} initial={initial} today={today} />
    </ActionForm>
  );
}
