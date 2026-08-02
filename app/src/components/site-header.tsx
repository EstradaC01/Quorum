"use client";

import Link from "next/link";
import { ConnectButton } from "@mysten/dapp-kit";

export function SiteHeader() {
  return (
    <header className="border-b border-neutral-800">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-sm font-semibold tracking-tight">
          Quorum
        </Link>
        <nav className="flex items-center gap-4 text-sm text-neutral-400">
          <Link href="/create" className="hover:text-neutral-100">
            New DAO
          </Link>
          <ConnectButton />
        </nav>
      </div>
    </header>
  );
}
