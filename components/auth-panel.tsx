import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import product from "@/components/product/product.module.css";

export function AuthPanel({ children }: { children: ReactNode }) {
  return <div className={`${product.page} max-w-[29rem]`}>
    <Card className="w-full p-6 sm:p-8">{children}</Card>
  </div>;
}
