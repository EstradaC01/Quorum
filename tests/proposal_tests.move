#[test_only]
module quorum::proposal_tests {
    use std::string;
    use sui::test_scenario::{Self as ts};
    use sui::clock;
    use quorum::dao;
    use quorum::proposal;

    const ADMIN: address = @0xAD;
    const ALICE: address = @0xA1;
    const BOB: address = @0xB0;

    fun options(): vector<std::string::String> {
        vector[string::utf8(b"Yes"), string::utf8(b"No")]
    }

    #[test]
    fun happy_path_tally_is_correct() {
        let mut scenario = ts::begin(ADMIN);
        {
            let ctx = ts::ctx(&mut scenario);
            let (dao, cap) = dao::create(string::utf8(b"Barangay Devs"), ctx);
            dao::share_for_test(dao);
            transfer::public_transfer(cap, ADMIN);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut dao = ts::take_shared<dao::Dao>(&scenario);
            let cap = ts::take_from_sender<dao::AdminCap>(&scenario);
            let ctx = ts::ctx(&mut scenario);
            let proposal = proposal::create_for_test(&mut dao, string::utf8(b"Adopt Move?"), options(), 1_000, ctx);
            proposal::share_for_test(proposal);
            ts::return_shared(dao);
            ts::return_to_sender(&scenario, cap);
        };

        let clock = clock::create_for_testing(ts::ctx(&mut scenario));

        ts::next_tx(&mut scenario, ALICE);
        {
            let mut proposal = ts::take_shared<proposal::Proposal>(&scenario);
            let ctx = ts::ctx(&mut scenario);
            proposal::vote(&mut proposal, 0, &clock, ctx);
            ts::return_shared(proposal);
        };

        ts::next_tx(&mut scenario, BOB);
        {
            let mut proposal = ts::take_shared<proposal::Proposal>(&scenario);
            let ctx = ts::ctx(&mut scenario);
            proposal::vote(&mut proposal, 1, &clock, ctx);
            ts::return_shared(proposal);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let dao = ts::take_shared<dao::Dao>(&scenario);
            let cap = ts::take_from_sender<dao::AdminCap>(&scenario);
            let mut proposal = ts::take_shared<proposal::Proposal>(&scenario);
            let ctx = ts::ctx(&mut scenario);
            proposal::close(&cap, &dao, &mut proposal, ctx);

            let tallies = proposal::tallies(&proposal);
            assert!(tallies[0] == 1, 0);
            assert!(tallies[1] == 1, 1);
            assert!(proposal::is_closed(&proposal), 2);

            ts::return_shared(dao);
            ts::return_shared(proposal);
            ts::return_to_sender(&scenario, cap);
        };

        clock::destroy_for_testing(clock);

        ts::next_tx(&mut scenario, ALICE);
        {
            let receipt = ts::take_from_sender<proposal::VoteReceipt>(&scenario);
            assert!(proposal::receipt_option(&receipt) == 0, 3);
            proposal::destroy_receipt_for_test(receipt);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = proposal::EAlreadyVoted)]
    fun double_vote_from_same_address_aborts() {
        let mut scenario = ts::begin(ADMIN);
        {
            let ctx = ts::ctx(&mut scenario);
            let (dao, cap) = dao::create(string::utf8(b"Barangay Devs"), ctx);
            dao::share_for_test(dao);
            transfer::public_transfer(cap, ADMIN);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut dao = ts::take_shared<dao::Dao>(&scenario);
            let ctx = ts::ctx(&mut scenario);
            let proposal = proposal::create_for_test(&mut dao, string::utf8(b"Adopt Move?"), options(), 1_000, ctx);
            proposal::share_for_test(proposal);
            ts::return_shared(dao);
        };

        let clock = clock::create_for_testing(ts::ctx(&mut scenario));

        // Alice votes once successfully...
        ts::next_tx(&mut scenario, ALICE);
        {
            let mut proposal = ts::take_shared<proposal::Proposal>(&scenario);
            let ctx = ts::ctx(&mut scenario);
            proposal::vote(&mut proposal, 0, &clock, ctx);
            ts::return_shared(proposal);
        };

        // ...then tries a second vote, on a different option, from the same
        // address, well within the deadline. The `voted` table on the
        // Proposal must reject this regardless of which option is picked.
        ts::next_tx(&mut scenario, ALICE);
        {
            let mut proposal = ts::take_shared<proposal::Proposal>(&scenario);
            let ctx = ts::ctx(&mut scenario);
            proposal::vote(&mut proposal, 1, &clock, ctx);
            ts::return_shared(proposal);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = proposal::EInvalidOption)]
    fun invalid_option_index_aborts() {
        let mut scenario = ts::begin(ADMIN);
        {
            let ctx = ts::ctx(&mut scenario);
            let (dao, cap) = dao::create(string::utf8(b"Barangay Devs"), ctx);
            dao::share_for_test(dao);
            transfer::public_transfer(cap, ADMIN);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut dao = ts::take_shared<dao::Dao>(&scenario);
            let ctx = ts::ctx(&mut scenario);
            let proposal = proposal::create_for_test(&mut dao, string::utf8(b"Adopt Move?"), options(), 1_000, ctx);
            proposal::share_for_test(proposal);
            ts::return_shared(dao);
        };

        let clock = clock::create_for_testing(ts::ctx(&mut scenario));

        ts::next_tx(&mut scenario, ALICE);
        {
            let mut proposal = ts::take_shared<proposal::Proposal>(&scenario);
            let ctx = ts::ctx(&mut scenario);
            proposal::vote(&mut proposal, 99, &clock, ctx);
            ts::return_shared(proposal);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = proposal::EVotingClosed)]
    fun voting_after_deadline_aborts() {
        let mut scenario = ts::begin(ADMIN);
        {
            let ctx = ts::ctx(&mut scenario);
            let (dao, cap) = dao::create(string::utf8(b"Barangay Devs"), ctx);
            dao::share_for_test(dao);
            transfer::public_transfer(cap, ADMIN);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut dao = ts::take_shared<dao::Dao>(&scenario);
            let ctx = ts::ctx(&mut scenario);
            let proposal = proposal::create_for_test(&mut dao, string::utf8(b"Adopt Move?"), options(), 1_000, ctx);
            proposal::share_for_test(proposal);
            ts::return_shared(dao);
        };

        let mut clock = clock::create_for_testing(ts::ctx(&mut scenario));
        clock::increment_for_testing(&mut clock, 5_000);

        ts::next_tx(&mut scenario, ALICE);
        {
            let mut proposal = ts::take_shared<proposal::Proposal>(&scenario);
            let ctx = ts::ctx(&mut scenario);
            proposal::vote(&mut proposal, 0, &clock, ctx);
            ts::return_shared(proposal);
        };

        clock::destroy_for_testing(clock);
        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = dao::EWrongDao)]
    fun non_admin_cap_from_other_dao_cannot_create_proposal() {
        let mut scenario = ts::begin(ADMIN);
        let mut dao_a_id_opt;
        {
            let ctx = ts::ctx(&mut scenario);
            let (dao_a, cap_a) = dao::create(string::utf8(b"Dao A"), ctx);
            let (dao_b, cap_b) = dao::create(string::utf8(b"Dao B"), ctx);
            dao_a_id_opt = option::some(dao::id(&dao_a));
            dao::share_for_test(dao_a);
            dao::share_for_test(dao_b);
            transfer::public_transfer(cap_a, ADMIN);
            transfer::public_transfer(cap_b, BOB);
        };

        ts::next_tx(&mut scenario, BOB);
        {
            let dao_a_id = dao_a_id_opt.extract();
            let dao_a = ts::take_shared_by_id<dao::Dao>(&scenario, dao_a_id);
            let cap_b = ts::take_from_sender<dao::AdminCap>(&scenario);
            // Bob's cap belongs to Dao B; using it against Dao A must abort.
            dao::assert_admin(&dao_a, &cap_b);
            ts::return_shared(dao_a);
            ts::return_to_sender(&scenario, cap_b);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = proposal::EAlreadyClosed)]
    fun closing_twice_aborts() {
        let mut scenario = ts::begin(ADMIN);
        {
            let ctx = ts::ctx(&mut scenario);
            let (dao, cap) = dao::create(string::utf8(b"Barangay Devs"), ctx);
            dao::share_for_test(dao);
            transfer::public_transfer(cap, ADMIN);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut dao = ts::take_shared<dao::Dao>(&scenario);
            let ctx = ts::ctx(&mut scenario);
            let proposal = proposal::create_for_test(&mut dao, string::utf8(b"Adopt Move?"), options(), 1_000, ctx);
            proposal::share_for_test(proposal);
            ts::return_shared(dao);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let dao = ts::take_shared<dao::Dao>(&scenario);
            let cap = ts::take_from_sender<dao::AdminCap>(&scenario);
            let mut proposal = ts::take_shared<proposal::Proposal>(&scenario);
            let ctx = ts::ctx(&mut scenario);
            proposal::close(&cap, &dao, &mut proposal, ctx);
            proposal::close(&cap, &dao, &mut proposal, ctx);
            ts::return_shared(dao);
            ts::return_shared(proposal);
            ts::return_to_sender(&scenario, cap);
        };

        ts::end(scenario);
    }

    #[test]
    #[expected_failure(abort_code = proposal::ETooFewOptions)]
    fun single_option_proposal_aborts() {
        let mut scenario = ts::begin(ADMIN);
        {
            let ctx = ts::ctx(&mut scenario);
            let (dao, cap) = dao::create(string::utf8(b"Barangay Devs"), ctx);
            dao::share_for_test(dao);
            transfer::public_transfer(cap, ADMIN);
        };

        ts::next_tx(&mut scenario, ADMIN);
        {
            let mut dao = ts::take_shared<dao::Dao>(&scenario);
            let ctx = ts::ctx(&mut scenario);
            let proposal = proposal::create_for_test(
                &mut dao,
                string::utf8(b"Bad proposal"),
                vector[string::utf8(b"Only one")],
                1_000,
                ctx,
            );
            proposal::share_for_test(proposal);
            ts::return_shared(dao);
        };

        ts::end(scenario);
    }
}
