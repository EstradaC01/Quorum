"use client";

import Link from "next/link";
import { useProposal } from "@/lib/hooks";

export function ProposalSummary({ proposalId }: { proposalId: string }) {
  const { data: proposal, isLoading } = useProposal(proposalId);

  if (isLoading || !proposal) return null;

  const totalVotes = proposal.tallies.reduce((sum, t) => sum + Number(t), 0);

  return (
    <Link href={`/proposal/${proposalId}`} className="card">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold">{proposal.title}</span>
        <span className={`tag ${proposal.closed ? "tag-neutral" : "tag-accent"}`}>
          {proposal.closed ? "Closed" : "Open"}
        </span>
      </div>
      <p className="mt-2 text-xs text-muted">
        {totalVotes} vote{totalVotes === 1 ? "" : "s"} cast
      </p>
    </Link>
  );
}
