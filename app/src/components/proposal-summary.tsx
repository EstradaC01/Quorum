"use client";

import Link from "next/link";
import { useProposal } from "@/lib/hooks";

export function ProposalSummary({ proposalId }: { proposalId: string }) {
  const { data: proposal, isLoading } = useProposal(proposalId);

  if (isLoading || !proposal) return null;

  const totalVotes = proposal.tallies.reduce((sum, t) => sum + Number(t), 0);

  return (
    <Link
      href={`/proposal/${proposalId}`}
      className="block rounded-md border border-neutral-800 px-4 py-3 hover:border-neutral-600"
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{proposal.title}</span>
        <span
          className={`text-xs ${proposal.closed ? "text-neutral-500" : "text-emerald-400"}`}
        >
          {proposal.closed ? "Closed" : "Open"}
        </span>
      </div>
      <p className="mt-1 text-xs text-neutral-500">
        {totalVotes} vote{totalVotes === 1 ? "" : "s"} cast
      </p>
    </Link>
  );
}
