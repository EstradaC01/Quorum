"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { Transaction } from "@mysten/sui/transactions";
import { useSignAndExecuteTransaction, useSuiClient } from "@mysten/dapp-kit";
import { QUORUM_PACKAGE_ID } from "@/lib/constants";
import { useAdminCapForDao } from "@/lib/hooks";

export default function NewProposalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: daoId } = use(params);
  const { data: adminCapId, isLoading: loadingCap } = useAdminCapForDao(daoId);
  const client = useSuiClient();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [options, setOptions] = useState(["Yes", "No"]);
  const [durationHours, setDurationHours] = useState(24);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateOption(index: number, value: string) {
    setOptions((prev) => prev.map((o, i) => (i === index ? value : o)));
  }

  function addOption() {
    setOptions((prev) => [...prev, ""]);
  }

  function removeOption(index: number) {
    setOptions((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = options.map((o) => o.trim()).filter(Boolean);
    if (!adminCapId || !title.trim() || trimmed.length < 2) return;

    setSubmitting(true);
    setError(null);
    try {
      const deadlineMs = Date.now() + durationHours * 60 * 60 * 1000;

      const tx = new Transaction();
      tx.moveCall({
        target: `${QUORUM_PACKAGE_ID}::proposal::create`,
        arguments: [
          tx.object(adminCapId),
          tx.object(daoId),
          tx.pure.string(title.trim()),
          tx.pure.vector("string", trimmed),
          tx.pure.u64(deadlineMs),
        ],
      });

      const result = await signAndExecute({ transaction: tx });
      const effects = await client.waitForTransaction({
        digest: result.digest,
        options: { showObjectChanges: true },
      });

      const proposalChange = effects.objectChanges?.find(
        (c) =>
          c.type === "created" &&
          "objectType" in c &&
          c.objectType.endsWith("::proposal::Proposal"),
      );

      if (proposalChange && "objectId" in proposalChange) {
        router.push(`/proposal/${proposalChange.objectId}`);
      } else {
        router.push(`/dao/${daoId}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transaction failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingCap) {
    return <p className="mx-auto max-w-md px-6 py-16 text-sm text-neutral-400">Loading...</p>;
  }

  if (!adminCapId) {
    return (
      <p className="mx-auto max-w-md px-6 py-16 text-sm text-neutral-400">
        Only the DAO&apos;s admin can open a proposal here.
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-xl font-semibold">Open a proposal</h1>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div>
          <label htmlFor="title" className="block text-sm text-neutral-300">
            Title
          </label>
          <input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Adopt Move for the next hackathon?"
            className="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm outline-none focus:border-neutral-500"
          />
        </div>

        <div>
          <span className="block text-sm text-neutral-300">Options</span>
          <div className="mt-1 space-y-2">
            {options.map((opt, i) => (
              <div key={i} className="flex gap-2">
                <input
                  value={opt}
                  onChange={(e) => updateOption(i, e.target.value)}
                  className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm outline-none focus:border-neutral-500"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(i)}
                    className="px-2 text-neutral-500 hover:text-neutral-300"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addOption}
            className="mt-2 text-xs text-neutral-400 hover:text-neutral-200"
          >
            + Add option
          </button>
        </div>

        <div>
          <label htmlFor="duration" className="block text-sm text-neutral-300">
            Voting window (hours)
          </label>
          <input
            id="duration"
            type="number"
            min={1}
            value={durationHours}
            onChange={(e) => setDurationHours(Number(e.target.value))}
            className="mt-1 w-32 rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm outline-none focus:border-neutral-500"
          />
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-900 disabled:opacity-50"
        >
          {submitting ? "Opening..." : "Open proposal"}
        </button>
      </form>
    </div>
  );
}
