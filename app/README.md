# Quorum frontend

Next.js UI for [Quorum](../README.md): connect a Sui wallet, create a DAO,
open a proposal, vote, and watch the tally update live from the chain.

Live at [quorum-estradacarl.vercel.app](https://quorum-estradacarl.vercel.app).

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The package ID and network are set in
[`src/lib/constants.ts`](src/lib/constants.ts), pointed at the testnet
deployment described in the [root README](../README.md#deploying-to-testnet).

## Structure

```
src/app/
  page.tsx                  landing page + DAO ID lookup
  create/                   start a new DAO
  dao/[id]/                 DAO overview + proposal list
  dao/[id]/new-proposal/    admin-only: open a proposal
  proposal/[id]/            vote and watch the live tally
src/lib/
  hooks.ts                  React Query hooks wrapping SuiClient reads
  constants.ts               deployed package ID, network, Clock object ID
```
