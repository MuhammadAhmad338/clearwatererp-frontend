import { voidPayment } from "@/app/actions/erp";
import { FormDialog } from "@/components/ui/action-form";
import { Field } from "@/components/ui/form";
import type { PartyKind } from "@/lib/types";

/** Voids a payment (e.g. a bounced cheque). The payment stays visible, crossed out, and the balance is restored. */
export function VoidPaymentButton({
  kind,
  partyId,
  paymentId,
  number,
  disabled,
  disabledReason,
}: {
  kind: PartyKind;
  partyId: string;
  paymentId: string;
  number: string;
  disabled?: boolean;
  disabledReason?: string;
}) {
  return (
    <FormDialog
      trigger="Void"
      variant="danger"
      size="sm"
      title={`Void ${number}`}
      description="The payment stays on record, crossed out, and the balance goes back up."
      action={voidPayment}
      submitLabel="Void payment"
      disabled={disabled}
      disabledReason={disabledReason}
    >
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={partyId} />
      <input type="hidden" name="paymentId" value={paymentId} />
      <Field label="Reason" name="reason" maxLength={500} placeholder="e.g. Cheque bounced" required autoFocus />
    </FormDialog>
  );
}
