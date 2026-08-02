/// A Dao is the shared object an org votes under. Anyone can read it;
/// only the matching AdminCap holder can open or close proposals against it.
module quorum::dao {
    use std::string::String;

    public struct Dao has key {
        id: UID,
        name: String,
        /// Number of proposals ever opened, used only to give each proposal
        /// a stable, human-readable index in events.
        proposal_count: u64,
    }

    /// Capability proving the right to administer a specific Dao. Minted once,
    /// alongside the Dao, and transferred to whoever created it. Move has no
    /// built-in access-control list, so the pattern here is standard Sui: an
    /// unforgeable object stands in for a permission.
    public struct AdminCap has key, store {
        id: UID,
        dao_id: ID,
    }

    const EWrongDao: u64 = 0;

    public fun create(name: String, ctx: &mut TxContext): (Dao, AdminCap) {
        let dao = Dao {
            id: object::new(ctx),
            name,
            proposal_count: 0,
        };
        let cap = AdminCap {
            id: object::new(ctx),
            dao_id: object::id(&dao),
        };
        (dao, cap)
    }

    /// Convenience entry point for the common case: share the Dao and keep
    /// the AdminCap in the caller's wallet.
    entry fun create_and_share(name: String, ctx: &mut TxContext) {
        let (dao, cap) = create(name, ctx);
        transfer::share_object(dao);
        transfer::public_transfer(cap, ctx.sender());
    }

    public fun assert_admin(dao: &Dao, cap: &AdminCap) {
        assert!(cap.dao_id == object::id(dao), EWrongDao);
    }

    public fun next_proposal_index(dao: &mut Dao): u64 {
        let index = dao.proposal_count;
        dao.proposal_count = index + 1;
        index
    }

    public fun name(dao: &Dao): String {
        dao.name
    }

    public fun id(dao: &Dao): ID {
        object::id(dao)
    }

    #[test_only]
    public fun share_for_test(dao: Dao) {
        transfer::share_object(dao);
    }

    #[test_only]
    public fun destroy_for_test(dao: Dao) {
        let Dao { id, name: _, proposal_count: _ } = dao;
        object::delete(id);
    }

    #[test_only]
    public fun destroy_cap_for_test(cap: AdminCap) {
        let AdminCap { id, dao_id: _ } = cap;
        object::delete(id);
    }
}
