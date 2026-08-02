"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Transaction } from "@mysten/sui/transactions";
import {
  useCurrentAccount,
  useSignAndExecuteTransaction,
  useSuiClient,
} from "@mysten/dapp-kit";
import { QUORUM_PACKAGE_ID } from "@/lib/constants";

export default function CreateDaoPage() {
  const account = useCurrentAccount();
  const client = useSuiClient();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();
  const router = useRouter();

  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!account || !name.trim()) return;

    setSubmitting(true);
    setError(null);
    try {
      const tx = new Transaction();
      tx.moveCall({
        target: `${QUORUM_PACKAGE_ID}::dao::create_and_share`,
        arguments: [tx.pure.string(name.trim())],
      });

      const result = await signAndExecute({ transaction: tx });
      const effects = await client.waitForTransaction({
        digest: result.digest,
        options: { showObjectChanges: true },
      });

      const daoChange = effects.objectChanges?.find(
        (c) =>
          c.type === "created" &&
          "objectType" in c &&
          c.objectType.endsWith("::dao::Dao"),
      );

      if (daoChange && "objectId" in daoChange) {
        router.push(`/dao/${daoChange.objectId}`);
      } else {
        setError("DAO created, but couldn't find its object ID in the response.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transaction failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-xl font-semibold">Start a new DAO</h1>
      <p className="mt-2 text-sm text-neutral-400">
        This creates a shared <code>Dao</code> object and sends the admin
        capability to your wallet. Only you will be able to open or close
        proposals under it.
      </p>

      {!account ? (
        <p className="mt-8 text-sm text-neutral-400">
          Connect a wallet to continue.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label htmlFor="name" className="block text-sm text-neutral-300">
              Org name
            </label>
            <input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Barangay Devs"
              maxLength={100}
              className="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm outline-none focus:border-neutral-500"
            />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={submitting || !name.trim()}
            className="w-full rounded-md bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-900 disabled:opacity-50"
          >
            {submitting ? "Creating..." : "Create DAO"}
          </button>
        </form>
      )}
    </div>
  );
}
