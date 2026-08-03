"use client";

import Link from "next/link";
import { ConnectButton } from "@mysten/dapp-kit";

export function SiteHeader() {
  return (
    <header className="nav">
      <Link href="/" className="nav-brand">
        Quorum
      </Link>
      <Link href="/create">New DAO</Link>
      <a
        href="https://github.com/EstradaC01/Quorum"
        target="_blank"
        rel="noopener noreferrer"
      >
        Source
      </a>
      <ConnectButton />
    </header>
  );
}
