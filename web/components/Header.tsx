"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { WalletButton } from "./WalletButton";

const PAGES = [
  { href: "/", name: "Vault" },
  { href: "/history", name: "History" },
  { href: "/admin", name: "Admin" },
  { href: "/architecture", name: "Architecture" },
];

export function Header() {
  const path = usePathname();
  return (
    <header className="bg-cloth text-white [&_:focus-visible]:outline-white">
      <a href="#main" className="sr-only focus:not-sr-only focus:block focus:px-6 focus:py-3">
        Skip to content
      </a>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 sm:gap-x-8 sm:px-6">
        <Link href="/" className="flex min-h-11 items-center font-head text-3xl leading-none font-semibold">
          <span lang="hi" aria-hidden="true" className="mr-2 hidden opacity-80 sm:inline">
            कोश
          </span>
          Kosha
        </Link>
        <nav aria-label="Main" className="order-last -mx-2 flex w-full flex-wrap sm:order-none sm:mx-0 sm:w-auto sm:gap-1">
          {PAGES.map((page) => (
            <Link
              key={page.href}
              href={page.href}
              aria-current={path === page.href ? "page" : undefined}
              className="flex min-h-11 items-center border-b-2 border-transparent px-2 hover:border-white/60 aria-[current]:border-white aria-[current]:font-semibold sm:px-3"
            >
              {page.name}
            </Link>
          ))}
        </nav>
        <div className="ml-auto">
          <WalletButton />
        </div>
      </div>
      <div className="stitch" />
    </header>
  );
}
