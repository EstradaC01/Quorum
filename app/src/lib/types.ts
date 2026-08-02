export type DaoFields = {
  name: string;
  proposal_count: string;
};

export type ProposalFields = {
  dao_id: string;
  index: string;
  title: string;
  options: string[];
  tallies: string[];
  deadline_ms: string;
  closed: boolean;
};

export type AdminCapFields = {
  dao_id: string;
};

export type VoteReceiptFields = {
  proposal_id: string;
  option_index: string;
};
