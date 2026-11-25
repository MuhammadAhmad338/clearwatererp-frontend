"use client";

import { useSyncExternalStore } from "react";
import { CheckCircleIcon } from "@/components/icons";
import { CopyButton } from "@/components/ui/form";

const subscribe = () => () => {};

/** Shows a temporary password once, with a ready-to-send message for WhatsApp. */
export function CredentialsPanel({
  title,
  email,
  temporaryPassword,
  companyName,
}: {
  title: string;
  email: string;
  temporaryPassword: string;
  companyName?: string;
}) {
  // The app's own address, read in the browser (empty during server render).
  const origin = useSyncExternalStore(subscribe, () => window.location.origin, () => "");
  const loginUrl = `${origin}/login`;

  const message = [
    companyName ? `Your ClearwaterERP account for ${companyName} is ready.` : "Your ClearwaterERP password has been reset.",
    "",
    `Sign in: ${loginUrl}`,
    `Email: ${email}`,
    `Temporary password: ${temporaryPassword}`,
    "",
    "You'll be asked to choose your own password when you first sign in.",
  ].join("\n");

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5">
      <div className="flex items-start gap-2.5">
        <CheckCircleIcon className="mt-0.5 size-5 shrink-0 text-emerald-600" />
        <div>
          <p className="font-semibold text-emerald-900">{title}</p>
          <p className="text-sm text-emerald-800">
            The temporary password is shown only once. Copy it now. The user must change it when they sign in.
          </p>
        </div>
      </div>

      <dl className="mt-4 divide-y divide-emerald-100 rounded-lg border border-emerald-100 bg-white text-sm">
        <div className="flex items-center justify-between gap-3 px-4 py-2.5">
          <dt className="text-slate-500">Email</dt>
          <dd className="flex items-center gap-2 font-medium text-slate-900">
            <span className="truncate">{email}</span>
            <CopyButton text={email} />
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 px-4 py-2.5">
          <dt className="text-slate-500">Temporary password</dt>
          <dd className="flex items-center gap-2">
            <code className="rounded bg-slate-100 px-2 py-0.5 font-mono text-sm font-semibold text-slate-900">
              {temporaryPassword}
            </code>
            <CopyButton text={temporaryPassword} />
          </dd>
        </div>
      </dl>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between">
          <p className="text-sm font-medium text-slate-700">Message to send on WhatsApp</p>
          <CopyButton text={message} label="Copy message" />
        </div>
        <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3 font-sans text-sm text-slate-700">
          {message}
        </pre>
      </div>
    </div>
  );
}
