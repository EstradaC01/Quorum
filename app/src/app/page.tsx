"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { isValidSuiObjectId } from "@mysten/sui/utils";
import styles from "./page.module.css";

const REPO_URL = "https://github.com/EstradaC01/Quorum";

const FEATURES = [
  {
    num: "01",
    title: "A proposal, fixed at birth",
    body: (
      <>
        An <code>AdminCap</code> holder opens a <code>Proposal</code> with its
        options and deadline set once, together. Nobody adds a choice mid-vote
        or moves the deadline after watching the tally — the shape of the
        question is locked before the first vote lands.
      </>
    ),
  },
  {
    num: "02",
    title: "A receipt, not a row in a table",
    body: (
      <>
        Voting mints a <code>VoteReceipt</code> straight into the voter&apos;s
        wallet — non-transferable, unforgeable, and the reason a double vote
        can&apos;t happen: Sui already guarantees an object has exactly one
        owner, so that guarantee <em>is</em> the guard, not a lookup a bug could
        slip past.
      </>
    ),
  },
  {
    num: "03",
    title: "A close, that closes",
    body: (
      <>
        Only the matching <code>AdminCap</code> can call <code>close()</code>,
        and once closed a <code>Proposal</code> stays closed — the final tally
        is emitted as an event and stands, permanently attributable to the org
        that ran the vote.
      </>
    ),
  },
];

const CHAIN = [
  { tag: "create()", left: "Dao", arrow: "+", right: "AdminCap" },
  { tag: "open", left: "AdminCap", arrow: "→", right: "Proposal" },
  { tag: "vote()", left: "Proposal", arrow: "→", right: "VoteReceipt" },
  { tag: "close()", left: "AdminCap", arrow: "→", right: "Proposal (closed)" },
];

export default function Home() {
  const router = useRouter();
  const [lookup, setLookup] = useState("");
  const [error, setError] = useState<string | null>(null);

  function goToDao(e: React.FormEvent) {
    e.preventDefault();
    const id = lookup.trim();
    if (!isValidSuiObjectId(id)) {
      setError("That doesn't look like a Sui object ID.");
      return;
    }
    setError(null);
    router.push(`/dao/${id}`);
  }

  return (
    <>
      <div className={styles.wrap}>
        <section className={styles.hero}>
          <h1 className={styles.display}>
            <span className={styles.line}>Vote once,</span>{" "}
            <span className={styles.line}>count it forever.</span>
          </h1>
          <p className={styles.sub}>
            Quorum is a Move package for small orgs that need a proposal, a
            deadline and a tally nobody can dispute. Every address gets exactly
            one vote per proposal, enforced on-chain — not by an admin&apos;s
            spreadsheet.
          </p>
          <div className={styles.row}>
            <Link href="/create" className="btn btn-primary">
              Start a DAO
            </Link>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost"
            >
              Read the source
            </a>
          </div>

          <form className={styles.lookup} onSubmit={goToDao}>
            <label htmlFor="lookup" className={styles.lookupLabel}>
              Have a DAO object ID?
            </label>
            <input
              id="lookup"
              className="input"
              type="text"
              value={lookup}
              onChange={(e) => setLookup(e.target.value)}
              placeholder="0x..."
            />
            <button type="submit" className="btn btn-secondary">
              Go
            </button>
          </form>
          {error && <p className={styles.error}>{error}</p>}
        </section>

        <hr className="rule2" />

        <section className={styles.stats} aria-label="Quorum, by the mechanism">
          <div className={styles.statGrid}>
            <div>
              <p className={styles.statNum}>1</p>
              <p className={styles.statLabel}>
                Vote per address, per proposal — object-enforced
              </p>
            </div>
            <div>
              <p className={styles.statNum}>0</p>
              <p className={styles.statLabel}>Off-chain tallies to trust</p>
            </div>
            <div>
              <p className={styles.statNum}>2+</p>
              <p className={styles.statLabel}>Options per proposal, minimum</p>
            </div>
            <div>
              <p className={styles.statNum}>testnet</p>
              <p className={styles.statLabel}>Live now on Sui</p>
            </div>
          </div>
        </section>

        <hr className="rule2" />

        <section className={styles.features} id="mechanism">
          <span className="kicker">How Quorum votes</span>
          {FEATURES.map((f) => (
            <div className={styles.feature} key={f.num}>
              <p className={styles.fNum}>{f.num}</p>
              <h2 className={styles.fTitle}>{f.title}</h2>
              <p className={styles.fCopy}>{f.body}</p>
            </div>
          ))}
        </section>

        <section className={styles.split} id="chain">
          <div>
            <span className="kicker">The object model</span>
            <h2 className={styles.splitTitle}>
              Every guarantee is an object, not a promise
            </h2>
            <p className={styles.note}>
              Move has no built-in access-control list, so Quorum doesn&apos;t
              reach for one. Administration is a capability you hold or
              don&apos;t; a cast vote is a receipt you hold or don&apos;t. The
              chain enforces the org, not a database somewhere trusting the
              frontend to ask nicely.
            </p>
          </div>
          <div
            className={`${styles.chain} elev-sm`}
            role="img"
            aria-label="Object flow: Dao and AdminCap are created together; the AdminCap authorizes opening a Proposal; voting mints a VoteReceipt; AdminCap authorizes closing the Proposal."
          >
            {CHAIN.map((r) => (
              <div className={styles.chainRow} key={r.tag}>
                <span className={styles.chainTag}>{r.tag}</span>
                <span className={styles.chainObj}>{r.left}</span>
                <span className={styles.chainArrow}>{r.arrow}</span>
                <span className={styles.chainObj}>{r.right}</span>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.quote}>
          <figure>
            <blockquote>
              &ldquo;We stopped arguing about who counted the votes. The chain
              counted them, and the receipt is sitting in everyone&apos;s
              wallet.&rdquo;
            </blockquote>
            <figcaption>&mdash; an early Quorum org, testnet</figcaption>
          </figure>
        </section>
      </div>

      <section className={styles.close} id="start">
        <div className={styles.wrap}>
          <h3 className={styles.closeTitle}>
            <span className={styles.line}>Open your first proposal.</span>
          </h3>
          <div className={styles.closeRow}>
            <Link href="/create" className={`btn ${styles.btnInverse}`}>
              Start a DAO — free on testnet
            </Link>
          </div>
        </div>
      </section>

      <div className={styles.wrap}>
        <footer className={styles.footer}>
          Quorum is open source —{" "}
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
            github.com/EstradaC01/Quorum
          </a>
          .
        </footer>
      </div>
    </>
  );
}
