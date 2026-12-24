import { ExternalLink } from "lucide-react";
import product from "@/components/product/product.module.css";

export function ColabLauncher({ compact = false }: { compact?: boolean }) {
  const link = (
    <a className={product.action} href="https://colab.new" target="_blank" rel="noopener noreferrer"
      aria-label="Create notebook in Google Colab (opens a blank notebook in a new tab)">
      <svg aria-hidden="true" width="26" height="18" viewBox="0 0 40 24" fill="none" strokeWidth="6">
        <path stroke="#F9AB00" d="M18 6a9 9 0 1 0 0 12"/>
        <circle stroke="#F9AB00" cx="28" cy="12" r="9"/>
        <path stroke="#E8710A" d="M5.64 18.36a9 9 0 0 1 0-12M21.64 18.36a9 9 0 0 1 0-12"/>
      </svg>
      Create notebook <ExternalLink size={15} aria-hidden="true"/>
    </a>
  );
  if (compact) return link;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
      {link}
      <span className="text-sm text-muted-foreground">Practice in Google Colab — no local setup required.</span>
    </div>
  );
}
