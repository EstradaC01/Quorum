"use client";

import { useQuery } from "@tanstack/react-query";
import { useCurrentAccount, useSuiClient } from "@mysten/dapp-kit";
import { QUORUM_PACKAGE_ID } from "./constants";
import type { AdminCapFields, DaoFields, ProposalFields } from "./types";

export function useDao(daoId: string) {
  const client = useSuiClient();
  return useQuery({
    queryKey: ["dao", daoId],
    queryFn: async () => {
      const obj = await client.getObject({ id: daoId, options: { showContent: true } });
      if (obj.data?.content?.dataType !== "moveObject") return null;
      return obj.data.content.fields as unknown as DaoFields;
    },
  });
}

export function useAdminCapForDao(daoId: string) {
  const account = useCurrentAccount();
  const client = useSuiClient();
  return useQuery({
    queryKey: ["adminCap", daoId, account?.address],
    enabled: !!account,
    queryFn: async () => {
      const owned = await client.getOwnedObjects({
        owner: account!.address,
        filter: { StructType: `${QUORUM_PACKAGE_ID}::dao::AdminCap` },
        options: { showContent: true },
      });
      const match = owned.data.find((o) => {
        if (o.data?.content?.dataType !== "moveObject") return false;
        const fields = o.data.content.fields as unknown as AdminCapFields;
        return fields.dao_id === daoId;
      });
      return match?.data?.objectId ?? null;
    },
  });
}

export function useProposalsForDao(daoId: string) {
  const client = useSuiClient();
  return useQuery({
    queryKey: ["proposals", daoId],
    queryFn: async () => {
      const events = await client.queryEvents({
        query: { MoveEventType: `${QUORUM_PACKAGE_ID}::proposal::ProposalCreated` },
        order: "descending",
      });
      const ids = events.data
        .map((e) => e.parsedJson as { proposal_id: string; dao_id: string })
        .filter((p) => p.dao_id === daoId)
        .map((p) => p.proposal_id);
      return ids;
    },
  });
}

export function useProposal(proposalId: string) {
  const client = useSuiClient();
  return useQuery({
    queryKey: ["proposal", proposalId],
    queryFn: async () => {
      const obj = await client.getObject({ id: proposalId, options: { showContent: true } });
      if (obj.data?.content?.dataType !== "moveObject") return null;
      return obj.data.content.fields as unknown as ProposalFields;
    },
    refetchInterval: 4000,
  });
}

export function useVoteReceipt(proposalId: string) {
  const account = useCurrentAccount();
  const client = useSuiClient();
  return useQuery({
    queryKey: ["voteReceipt", proposalId, account?.address],
    enabled: !!account,
    queryFn: async () => {
      const owned = await client.getOwnedObjects({
        owner: account!.address,
        filter: { StructType: `${QUORUM_PACKAGE_ID}::proposal::VoteReceipt` },
        options: { showContent: true },
      });
      const match = owned.data.find((o) => {
        if (o.data?.content?.dataType !== "moveObject") return false;
        const fields = o.data.content.fields as unknown as {
          proposal_id: string;
          option_index: string;
        };
        return fields.proposal_id === proposalId;
      });
      if (match?.data?.content?.dataType !== "moveObject") return null;
      const fields = match.data.content.fields as unknown as {
        option_index: string;
      };
      return Number(fields.option_index);
    },
  });
}
