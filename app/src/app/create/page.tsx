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
      <span className="kicker">New organization</span>
      <h1 className="text-3xl">Start a new DAO</h1>
      <p className="mt-4 text-muted text-sm">
        This creates a shared <code>Dao</code> object and sends the admin
        capability to your wallet. Only you will be able to open or close
        proposals under it.
      </p>

      {!account ? (
        <p className="mt-8 text-sm text-muted">Connect a wallet to continue.</p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label htmlFor="name" className="field-label">
              Org name
            </label>
            <input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Barangay Devs"
              maxLength={100}
              className="input"
            />
          </div>

          {error && (
            <p className="text-sm" style={{ color: "var(--color-accent-700)" }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !name.trim()}
            className="btn btn-primary btn-block"
          >
            {submitting ? "Creating..." : "Create DAO"}
          </button>
        </form>
      )}
    </div>
  );
}
