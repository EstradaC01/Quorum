"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { isValidSuiObjectId } from "@mysten/sui/utils";

export default function Home() {
  const router = useRouter();
  const [lookup, setLookup] = useState("");
  const [error, setError] = useState<string | null>(null);

  function goToDao(e: React.FormEvent) {
    e.preventDefault();
    const id = lookup.trim();
    if (!isValidSuiObjectId(id)) {
      setError("That doesn't look like a Sui object ID.");
      return;
    }
    setError(null);
    router.push(`/dao/${id}`);
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-24">
      <p className="text-xs uppercase tracking-wide text-neutral-500">
        On-chain governance on Sui
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        Vote once, count it forever.
      </h1>
      <p className="mt-4 max-w-lg text-neutral-400">
        Quorum is a Move package for small orgs that need a proposal, a
        deadline and a tally nobody can dispute. Every address gets exactly
        one vote per proposal, enforced on-chain, not by an admin&apos;s
        spreadsheet.
      </p>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/create"
          className="rounded-md bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-900"
        >
          Start a DAO
        </Link>
        <a
          href="https://github.com/EstradaC01/Quorum"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-md border border-neutral-700 px-4 py-2 text-sm hover:border-neutral-500"
        >
          View source
        </a>
      </div>

      <form onSubmit={goToDao} className="mt-16 border-t border-neutral-800 pt-8">
        <label htmlFor="lookup" className="block text-sm text-neutral-300">
          Have a DAO object ID already?
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="lookup"
            value={lookup}
            onChange={(e) => setLookup(e.target.value)}
            placeholder="0x..."
            className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm font-mono outline-none focus:border-neutral-500"
          />
          <button
            type="submit"
            className="rounded-md border border-neutral-700 px-4 py-2 text-sm hover:border-neutral-500"
          >
            Go
          </button>
        </div>
        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
      </form>
    </div>
  );
}
