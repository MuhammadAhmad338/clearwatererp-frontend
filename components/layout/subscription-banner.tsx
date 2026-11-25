import { AlertIcon } from "@/components/icons";
import { formatDate } from "@/lib/format";

/** Days before the paid-until date when the renewal reminder starts showing. */
const REMINDER_DAYS = 7;

type Props = {
  status: "Active" | "Expired";
  daysLeft: number;
  paidUntil: string;
  contact: { href: string; label: string } | null;
};

export function SubscriptionBanner({ status, daysLeft, paidUntil, contact }: Props) {
  const expired = status === "Expired";
  if (!expired && daysLeft > REMINDER_DAYS) return null;

  const when = daysLeft === 0 ? "today" : `in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`;
  const message = expired
    ? `Your subscription expired on ${formatDate(paidUntil)}. Your data is safe but read-only: you can view everything, but can't make changes until you renew.`
    : `Your subscription ends ${when} (${formatDate(paidUntil)}). Renew to keep making changes without interruption.`;

  return (
    <div
      role={expired ? "alert" : "status"}
      className={`flex flex-col gap-3 border-b px-4 py-3 text-sm sm:flex-row sm:items-center sm:px-6 lg:px-8 ${
        expired ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-900"
      }`}
    >
      <div className="flex flex-1 items-start gap-2.5">
        <AlertIcon className="mt-px size-4 shrink-0" />
        <p>{message}</p>
      </div>
      {contact ? (
        <a
          href={contact.href}
          target="_blank"
          rel="noopener noreferrer"
          className={`shrink-0 rounded-lg px-3 py-1.5 text-center text-sm font-semibold text-white ${
            expired ? "bg-red-600 hover:bg-red-700" : "bg-amber-600 hover:bg-amber-700"
          }`}
        >
          Renew · {contact.label}
        </a>
      ) : (
        <span className="shrink-0 font-semibold">Contact us to renew.</span>
      )}
    </div>
  );
}
