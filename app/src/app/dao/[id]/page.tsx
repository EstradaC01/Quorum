"use client";

import { use } from "react";
import Link from "next/link";
import { useDao, useAdminCapForDao, useProposalsForDao } from "@/lib/hooks";
import { ProposalSummary } from "@/components/proposal-summary";

export default function DaoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: dao, isLoading } = useDao(id);
  const { data: adminCapId } = useAdminCapForDao(id);
  const { data: proposalIds } = useProposalsForDao(id);

  if (isLoading) {
    return <p className="mx-auto max-w-2xl px-6 py-16 text-sm text-muted">Loading...</p>;
  }

  if (!dao) {
    return (
      <p className="mx-auto max-w-2xl px-6 py-16 text-sm text-muted">
        No DAO found at this address on the current network.
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <span className="kicker">DAO</span>
      <h1 className="text-3xl">{dao.name}</h1>
      <p className="mt-3 text-sm text-muted">
        {dao.proposal_count} proposal{dao.proposal_count === "1" ? "" : "s"} opened so far.
      </p>

      {adminCapId && (
        <Link
          href={`/dao/${id}/new-proposal`}
          className="btn btn-primary mt-6"
        >
          Open a proposal
        </Link>
      )}

      <hr className="rule2 mt-10" />

      <div className="mt-6 space-y-3">
        {proposalIds?.length ? (
          proposalIds.map((pid) => <ProposalSummary key={pid} proposalId={pid} />)
        ) : (
          <p className="text-sm text-muted">No proposals yet.</p>
        )}
      </div>
    </div>
  );
}
