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
    return <p className="mx-auto max-w-2xl px-6 py-16 text-sm text-neutral-400">Loading...</p>;
  }

  if (!dao) {
    return (
      <p className="mx-auto max-w-2xl px-6 py-16 text-sm text-neutral-400">
        No DAO found at this address on the current network.
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <p className="text-xs uppercase tracking-wide text-neutral-500">DAO</p>
      <h1 className="mt-1 text-2xl font-semibold">{dao.name}</h1>
      <p className="mt-2 text-sm text-neutral-400">
        {dao.proposal_count} proposal{dao.proposal_count === "1" ? "" : "s"} opened so far.
      </p>

      {adminCapId && (
        <Link
          href={`/dao/${id}/new-proposal`}
          className="mt-6 inline-block rounded-md bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-900"
        >
          Open a proposal
        </Link>
      )}

      <div className="mt-10 space-y-3">
        {proposalIds?.length ? (
          proposalIds.map((pid) => <ProposalSummary key={pid} proposalId={pid} />)
        ) : (
          <p className="text-sm text-neutral-500">No proposals yet.</p>
        )}
      </div>
    </div>
  );
}
