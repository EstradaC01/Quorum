# Quorum

Lightweight on-chain governance for small orgs, built as a Sui Move package.

Anyone can spin up a `Dao`, open a `Proposal` under it with a deadline and a
set of options, and let members vote. Results are tallied on-chain and are
final once the proposal is closed.

## Why Move, and why this shape

Sui's object model makes some governance guarantees free that a Solidity
mapping-based contract has to earn by hand:

- **Only the DAO creator can open or close proposals.** Enforced with an
  `AdminCap` object rather than an `owner` address check — the capability
  itself is unforgeable, and there is nothing to reset if a key gets
  compromised in a way an address-based check would still trust.
- **Nobody can vote twice.** Each address gets one entry in a `Table` on the
  `Proposal` the moment it votes; a second vote from that address aborts.
  The voter also walks away holding a non-transferable `VoteReceipt` object
  as on-chain proof of how they voted, wallet-visible without an indexer.
- **Every proposal needs at least two options and a deadline**, checked at
  creation, so a malformed proposal can never be opened in the first place.

## Package layout

```
sources/
  dao.move        Dao (shared org record) + AdminCap (admin capability)
  proposal.move   Proposal, VoteReceipt, and all voting logic
tests/
  proposal_tests.move   Happy path + seven abuse-case tests
```

## Building and testing

Requires the [Sui CLI](https://docs.sui.io/guides/developer/getting-started/sui-install).

```
sui move build
sui move test
```

## Deploying to testnet

```
sui client faucet                 # fund your active address (web faucet if the CLI one is down)
sui client publish --gas-budget 100000000
```

Note the `packageId` from the publish output — the frontend needs it.

Published package: [`0x9139335037e0df664fa104be5202704d3c95cc570bfbda0be180b240f8c2a897`](https://testnet.suivision.xyz/package/0x9139335037e0df664fa104be5202704d3c95cc570bfbda0be180b240f8c2a897)
Network: Sui testnet

## Using it

Create a DAO (shares a `Dao` object, sends you the `AdminCap`):

```
sui client call --package 0x9139335037e0df664fa104be5202704d3c95cc570bfbda0be180b240f8c2a897 --module dao --function create_and_share \
  --args "'Barangay Devs'" --gas-budget 10000000
```

Open a proposal (admin only):

```
sui client call --package 0x9139335037e0df664fa104be5202704d3c95cc570bfbda0be180b240f8c2a897 --module proposal --function create \
  --args <ADMIN_CAP_ID> <DAO_ID> "'Adopt Move?'" '["Yes","No"]' <DEADLINE_MS> --gas-budget 10000000
```

Vote:

```
sui client call --package 0x9139335037e0df664fa104be5202704d3c95cc570bfbda0be180b240f8c2a897 --module proposal --function vote \
  --args <PROPOSAL_ID> <OPTION_INDEX> 0x6 --gas-budget 10000000
```

(`0x6` is the well-known object ID of Sui's shared `Clock`.)

## Frontend

Live at [quorum-estradacarl.vercel.app](https://quorum-estradacarl.vercel.app):
connect a wallet, create a DAO, open a proposal, vote, and watch the tally
update live from on-chain events. Source is in [`app/`](app), see
[app/README.md](app/README.md) for local setup.
