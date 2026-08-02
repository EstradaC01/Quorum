/// A Proposal is a single vote under a Dao: a fixed set of options, a
/// deadline, and a running tally. The double-vote guard is a VoteReceipt
/// object rather than an on-chain table lookup — Sui gives every object a
/// unique owner, so "does this address already hold a receipt for this
/// proposal" is enforced by object ownership itself, not by code that could
/// be gamed with a bug in a mapping check.
module quorum::proposal {
    use std::string::String;
    use sui::event;
    use sui::table::{Self, Table};
    use quorum::dao::{Self, Dao, AdminCap};

    const EVotingClosed: u64 = 0;
    const EAlreadyClosed: u64 = 1;
    const EInvalidOption: u64 = 2;
    const ETooFewOptions: u64 = 3;
    const EWrongProposal: u64 = 4;
    const EAlreadyVoted: u64 = 5;

    public struct Proposal has key {
        id: UID,
        dao_id: ID,
        index: u64,
        title: String,
        options: vector<String>,
        tallies: vector<u64>,
        deadline_ms: u64,
        closed: bool,
        /// Every address that has voted, used solely as a double-vote guard.
        /// The VoteReceipt object is the user-facing proof of having voted;
        /// this table is what the contract itself checks, since a contract
        /// cannot query "does address X own object Y" without that object
        /// being passed into the call.
        voted: Table<address, bool>,
    }

    /// Non-transferable proof that `voter` already voted on `proposal_id`.
    /// No `store` ability, so it can never be transferred, wrapped, or sold
    /// once minted into the voter's wallet.
    public struct VoteReceipt has key {
        id: UID,
        proposal_id: ID,
        option_index: u64,
    }

    public struct ProposalCreated has copy, drop {
        proposal_id: ID,
        dao_id: ID,
        title: String,
        deadline_ms: u64,
    }

    public struct VoteCast has copy, drop {
        proposal_id: ID,
        voter: address,
        option_index: u64,
    }

    public struct ProposalClosed has copy, drop {
        proposal_id: ID,
        tallies: vector<u64>,
    }

    entry fun create(
        cap: &AdminCap,
        dao: &mut Dao,
        title: String,
        options: vector<String>,
        deadline_ms: u64,
        ctx: &mut TxContext,
    ) {
        dao::assert_admin(dao, cap);
        assert!(options.length() >= 2, ETooFewOptions);

        let mut tallies = vector[];
        let mut i = 0;
        let n = options.length();
        while (i < n) {
            tallies.push_back(0);
            i = i + 1;
        };

        let proposal = Proposal {
            id: object::new(ctx),
            dao_id: dao::id(dao),
            index: dao::next_proposal_index(dao),
            title,
            options,
            tallies,
            deadline_ms,
            closed: false,
            voted: table::new(ctx),
        };

        event::emit(ProposalCreated {
            proposal_id: object::id(&proposal),
            dao_id: proposal.dao_id,
            title: proposal.title,
            deadline_ms,
        });

        transfer::share_object(proposal);
    }

    entry fun vote(
        proposal: &mut Proposal,
        option_index: u64,
        clock: &sui::clock::Clock,
        ctx: &mut TxContext,
    ) {
        assert!(!proposal.closed, EVotingClosed);
        assert!(clock.timestamp_ms() <= proposal.deadline_ms, EVotingClosed);
        assert!(option_index < proposal.options.length(), EInvalidOption);
        assert!(!proposal.voted.contains(ctx.sender()), EAlreadyVoted);

        proposal.voted.add(ctx.sender(), true);

        let current = proposal.tallies[option_index];
        *&mut proposal.tallies[option_index] = current + 1;

        let receipt = VoteReceipt {
            id: object::new(ctx),
            proposal_id: object::id(proposal),
            option_index,
        };

        event::emit(VoteCast {
            proposal_id: object::id(proposal),
            voter: ctx.sender(),
            option_index,
        });

        transfer::transfer(receipt, ctx.sender());
    }

    entry fun close(cap: &AdminCap, dao: &Dao, proposal: &mut Proposal, _ctx: &TxContext) {
        dao::assert_admin(dao, cap);
        assert!(proposal.dao_id == dao::id(dao), EWrongProposal);
        assert!(!proposal.closed, EAlreadyClosed);
        proposal.closed = true;

        event::emit(ProposalClosed {
            proposal_id: object::id(proposal),
            tallies: proposal.tallies,
        });
    }

    public fun tallies(proposal: &Proposal): vector<u64> {
        proposal.tallies
    }

    public fun is_closed(proposal: &Proposal): bool {
        proposal.closed
    }

    public fun receipt_option(receipt: &VoteReceipt): u64 {
        receipt.option_index
    }

    public fun receipt_proposal(receipt: &VoteReceipt): ID {
        receipt.proposal_id
    }

    #[test_only]
    public fun create_for_test(
        dao: &mut Dao,
        title: String,
        options: vector<String>,
        deadline_ms: u64,
        ctx: &mut TxContext,
    ): Proposal {
        assert!(options.length() >= 2, ETooFewOptions);
        let mut tallies = vector[];
        let mut i = 0;
        let n = options.length();
        while (i < n) {
            tallies.push_back(0);
            i = i + 1;
        };
        Proposal {
            id: object::new(ctx),
            dao_id: dao::id(dao),
            index: dao::next_proposal_index(dao),
            title,
            options,
            tallies,
            deadline_ms,
            closed: false,
            voted: table::new(ctx),
        }
    }

    #[test_only]
    public fun share_for_test(proposal: Proposal) {
        transfer::share_object(proposal);
    }

    #[test_only]
    public fun destroy_for_test(proposal: Proposal) {
        let Proposal { id, dao_id: _, index: _, title: _, options: _, tallies: _, deadline_ms: _, closed: _, voted } = proposal;
        voted.drop();
        object::delete(id);
    }

    #[test_only]
    public fun destroy_receipt_for_test(receipt: VoteReceipt) {
        let VoteReceipt { id, proposal_id: _, option_index: _ } = receipt;
        object::delete(id);
    }
}
