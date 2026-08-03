"use client";

import { use, useState } from "react";
import { Transaction } from "@mysten/sui/transactions";
import {
  useCurrentAccount,
  useSignAndExecuteTransaction,
  useSuiClient,
} from "@mysten/dapp-kit";
import { QUORUM_PACKAGE_ID, SUI_CLOCK_OBJECT_ID } from "@/lib/constants";
import {
  useAdminCapForDao,
  useProposal,
  useVoteReceipt,
} from "@/lib/hooks";
import { useQueryClient } from "@tanstack/react-query";
import { useNow } from "@/lib/use-now";

export default function ProposalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: proposalId } = use(params);
  const account = useCurrentAccount();
  const client = useSuiClient();
  const queryClient = useQueryClient();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  const { data: proposal, isLoading } = useProposal(proposalId);
  const { data: myVote } = useVoteReceipt(proposalId);
  const { data: adminCapId } = useAdminCapForDao(proposal?.dao_id ?? "");

  const [pendingOption, setPendingOption] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const now = useNow();

  if (isLoading) {
    return <p className="mx-auto max-w-2xl px-6 py-16 text-sm text-muted">Loading...</p>;
  }

  if (!proposal) {
    return (
      <p className="mx-auto max-w-2xl px-6 py-16 text-sm text-muted">
        No proposal found at this address on the current network.
      </p>
    );
  }

  const totalVotes = proposal.tallies.reduce((sum, t) => sum + Number(t), 0);
  const deadline = Number(proposal.deadline_ms);
  const expired = now > deadline;
  const canVote = account && !proposal.closed && !expired && myVote === null;

  async function castVote(index: number) {
    setPendingOption(index);
    setError(null);
    try {
      const tx = new Transaction();
      tx.moveCall({
        target: `${QUORUM_PACKAGE_ID}::proposal::vote`,
        arguments: [
          tx.object(proposalId),
          tx.pure.u64(index),
          tx.object(SUI_CLOCK_OBJECT_ID),
        ],
      });
      const result = await signAndExecute({ transaction: tx });
      await client.waitForTransaction({ digest: result.digest });
      queryClient.invalidateQueries({ queryKey: ["proposal", proposalId] });
      queryClient.invalidateQueries({ queryKey: ["voteReceipt", proposalId] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Vote failed.");
    } finally {
      setPendingOption(null);
    }
  }

  async function closeProposal() {
    if (!adminCapId || !proposal) return;
    setError(null);
    try {
      const tx = new Transaction();
      tx.moveCall({
        target: `${QUORUM_PACKAGE_ID}::proposal::close`,
        arguments: [tx.object(adminCapId), tx.object(proposal.dao_id), tx.object(proposalId)],
      });
      const result = await signAndExecute({ transaction: tx });
      await client.waitForTransaction({ digest: result.digest });
      queryClient.invalidateQueries({ queryKey: ["proposal", proposalId] });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Close failed.");
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <span className="kicker">
        {proposal.closed ? "Closed proposal" : expired ? "Voting ended" : "Open proposal"}
      </span>
      <h1 className="text-3xl">{proposal.title}</h1>
      {!proposal.closed && !expired && (
        <p className="mt-3 text-sm text-muted">
          Voting closes {new Date(deadline).toLocaleString()}.
        </p>
      )}

      <hr className="rule2 mt-8" />

      <div className="mt-8 space-y-5">
        {proposal.options.map((option, i) => {
          const votes = Number(proposal.tallies[i]);
          const pct = totalVotes ? Math.round((votes / totalVotes) * 100) : 0;
          const isMine = myVote === i;

          return (
            <div key={i}>
              <div className="flex items-center justify-between text-sm">
                <span className={isMine ? "font-semibold" : ""}>
                  {option}
                  {isMine ? " (your vote)" : ""}
                </span>
                <span className="text-muted font-mono text-xs">
                  {votes} · {pct}%
                </span>
              </div>
              <div
                className="mt-2 h-2"
                style={{ background: "var(--color-surface)" }}
              >
                <div
                  className="h-2"
                  style={{
                    width: `${pct}%`,
                    background: isMine
                      ? "var(--color-accent)"
                      : "var(--color-neutral-600)",
                  }}
                />
              </div>
              {canVote && (
                <button
                  onClick={() => castVote(i)}
                  disabled={pendingOption !== null}
                  className="btn btn-secondary mt-3"
                >
                  {pendingOption === i ? "Voting..." : `Vote ${option}`}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {!account && (
        <p className="mt-8 text-sm text-muted">Connect a wallet to vote.</p>
      )}
      {account && myVote !== null && myVote !== undefined && (
        <p className="mt-8 text-sm text-muted">
          You already voted on this proposal.
        </p>
      )}
      {error && (
        <p className="mt-4 text-sm" style={{ color: "var(--color-accent-700)" }}>
          {error}
        </p>
      )}

      {adminCapId && !proposal.closed && (
        <button onClick={closeProposal} className="btn btn-secondary mt-8">
          Close voting
        </button>
      )}
    </div>
  );
}
