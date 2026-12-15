"use client";

import { useState } from "react";

type Vote = -1 | 0 | 1;

export function GuideVoting({ guideId }: { guideId: string }) {
  const storageKey = `steamfolio:guide-vote:${guideId}`;
  const [currentVote, setCurrentVote] = useState<Vote>(() => {
    if (typeof window === "undefined") return 0;
    try {
      const saved = Number(window.localStorage.getItem(storageKey));
      return saved === 1 || saved === -1 ? saved : 0;
    } catch {
      return 0;
    }
  });

  function vote(nextVote: Exclude<Vote, 0>) {
    const selectedVote: Vote = currentVote === nextVote ? 0 : nextVote;
    setCurrentVote(selectedVote);
    try {
      window.localStorage.setItem(storageKey, String(selectedVote));
    } catch {
      // Ignore storage errors in restricted browsing contexts.
    }
  }

  const up = currentVote === 1 ? 1 : 0;
  const down = currentVote === -1 ? 1 : 0;

  return (
    <>
      <button className="guide-vote-button" type="button" aria-label="Rate up" aria-pressed={currentVote === 1} onClick={() => vote(1)}>
        <i className="guide-icon guide-icon-up" />
      </button>
      <button className="guide-vote-button" type="button" aria-label="Rate down" aria-pressed={currentVote === -1} onClick={() => vote(-1)}>
        <i className="guide-icon guide-icon-down" />
      </button>
      <span className="guide-vote-status" role="status">{up} positive ratings and {down} negative ratings</span>
      <span className="guide-action-divider" />
    </>
  );
}
