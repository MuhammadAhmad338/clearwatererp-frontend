import Image from "next/image";

/** ClearwaterERP app icon. Size it with Tailwind, e.g. className="size-8". */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return <Image src="/logo.png" alt="" width={256} height={256} className={className} priority />;
}
