import { PrinterIcon } from "@/components/icons";
import { buttonClass } from "@/components/ui/button-class";

/** Opens the printable version in a new tab, where it can be printed or saved as PDF. */
export function PrintLink({ href, size = "md" }: { href: string; size?: "sm" | "md" }) {
  return (
    <a href={href} target="_blank" rel="noopener" className={buttonClass("secondary", size)}>
      <PrinterIcon className="size-4" /> Print / PDF
    </a>
  );
}
