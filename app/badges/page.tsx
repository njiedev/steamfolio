"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { steamfolioConfig } from "../../steamfolio.config";

type Sort = "completed" | "alphabetical" | "rarity";

export default function BadgesPage() {
  const { profile, badges } = steamfolioConfig;
  const [sort, setSort] = useState<Sort>("completed");
  const visibleBadges = useMemo(() => {
    if (sort === "alphabetical") return [...badges].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "rarity") return [...badges].sort((a, b) => a.rarity - b.rarity);
    return badges;
  }, [badges, sort]);

  return (
    <main className="badges-page">
      <header className="steam-header badges-global-header">
        <div className="steam-header-inner">
          <Link className="steam-logo" href="/" aria-label="Steam home"><img src="/steam-reference/7f0579a063c73126.svg" alt="STEAM" /></Link>
          <nav aria-label="Global Menu"><a href="https://store.steampowered.com/" target="_blank" rel="noreferrer">STORE</a><Link className="selected" href="/">COMMUNITY</Link><a href="https://store.steampowered.com/about/" target="_blank" rel="noreferrer">ABOUT</a><a href="https://help.steampowered.com/" target="_blank" rel="noreferrer">SUPPORT</a></nav>
          <div className="steam-account"><a className="install-steam" href="https://store.steampowered.com/about/" target="_blank" rel="noreferrer"><span>Install Steam</span></a><a href="https://steamcommunity.com/login/home/" target="_blank" rel="noreferrer">sign in</a><i /><a className="language" href="https://store.steampowered.com/account/languagepreferences/" target="_blank" rel="noreferrer">language</a></div>
        </div>
      </header>

      <div className="badges-shell">
        <div className="badges-profile-strip"><img src={profile.avatarSmall ?? profile.avatar} alt={profile.personaName} /><Link href="/">{profile.personaName}</Link><span>»</span><strong>Badges</strong></div>

        <section className="badges-xp-panel">
          <div className="badges-level">Level <b>{profile.level}</b></div>
          <strong>XP {profile.xp.toLocaleString()}</strong>
          <div className="badges-xp-progress"><span>{profile.xpToNextLevel.toLocaleString()} XP to reach Level {profile.level + 1}</span><i><b /></i></div>
        </section>

        <section className="badges-list-header">
          <h1>Badges</h1>
          <div><span>Sort by</span><button className={sort === "completed" ? "active" : ""} type="button" onClick={() => setSort("completed")}>Completed</button><button className={sort === "alphabetical" ? "active" : ""} type="button" onClick={() => setSort("alphabetical")}>A - Z</button><button className={sort === "rarity" ? "active" : ""} type="button" onClick={() => setSort("rarity")}>Rarity</button></div>
        </section>

        <section className="badges-list">
          {visibleBadges.map((badge) => (
            <a className="badge-row" id={badge.id} href={badge.url ?? "#"} target={badge.url?.startsWith("http") ? "_blank" : undefined} rel={badge.url?.startsWith("http") ? "noreferrer" : undefined} key={badge.id}>
              <h2>{badge.name}</h2>
              <div className="badge-row-content">
                <img src={badge.image} alt={badge.name} />
                <div><strong>{badge.name}</strong><span>{badge.description}</span><small>{badge.status}</small></div>
              </div>
            </a>
          ))}
        </section>
      </div>
    </main>
  );
}
