"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";

interface Props {
  href: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Sidebar nav link that auto-highlights when its href matches the current
 * pathname. Used in PortalShell.
 */
export function NavLink({ href, className, children }: Props) {
  const pathname = usePathname();
  const isActive =
    pathname === href ||
    (href !== "/" && href.length > 1 && pathname.startsWith(href + "/"));
  return (
    <Link href={href} className={clsx(className, isActive && "nav-item-active")}>
      {children}
    </Link>
  );
}
