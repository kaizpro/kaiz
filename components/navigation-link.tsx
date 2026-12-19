import Link from "next/link";
import type { ComponentProps } from "react";
import { LinkPending } from "./link-pending";

export default function NavigationLink({ children, ...props }: ComponentProps<typeof Link>) {
  return <Link {...props}>{children}<LinkPending/></Link>;
}
