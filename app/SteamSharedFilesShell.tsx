"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { steamfolioConfig } from "../steamfolio.config";

type Section = "Screenshots" | "Artwork" | "Videos" | "Workshop Items" | "Merchandise" | "Collections" | "Guides";

const tabs: Array<{ label: Section; href: string }> = [
  { label: "Screenshots", href: "/screenshots" },
  { label: "Artwork", href: "/artwork" },
  { label: "Videos", href: "/videos" },
  { label: "Workshop Items", href: "/workshop" },
  { label: "Merchandise", href: "/merchandise" },
  { label: "Collections", href: "/collections" },
  { label: "Guides", href: "/guides" },
];

export function SteamSharedFilesShell({ section, children }: { section: Section; children: ReactNode }) {
  const { profile } = steamfolioConfig;

  return (
    <main className="artwork-page sharedfiles-page">
      <header className="steam-header artwork-global-header">
        <div className="steam-header-inner">
          <Link className="steam-logo" href="/" aria-label="Steam home"><img src="/steam-reference/7f0579a063c73126.svg" alt="STEAM" /></Link>
          <nav aria-label="Global Menu"><a href="https://store.steampowered.com/" target="_blank" rel="noreferrer">STORE</a><Link className="selected" href="/">COMMUNITY</Link><a href="https://store.steampowered.com/about/" target="_blank" rel="noreferrer">ABOUT</a><a href="https://help.steampowered.com/" target="_blank" rel="noreferrer">SUPPORT</a></nav>
          <div className="steam-account"><a className="install-steam" href="https://store.steampowered.com/about/" target="_blank" rel="noreferrer"><span>Install Steam</span></a><a href="https://steamcommunity.com/login/home/" target="_blank" rel="noreferrer">sign in</a><i /><a className="language" href="https://store.steampowered.com/account/languagepreferences/" target="_blank" rel="noreferrer">language</a></div>
        </div>
      </header>

      <div className="artwork-subpage-shell">
        <section className="artwork-small-header-bg">
          <div className="artwork-small-header">
            <Link className="artwork-small-avatar" href="/">
              <img className="artwork-small-avatar-image" src={profile.avatarSmall ?? profile.avatar} alt={profile.personaName} />
              {profile.avatarFrame && <img className="artwork-small-avatar-frame" src={profile.avatarFrame} alt="" />}
            </Link>
            <div className="artwork-small-header-text">
              <div className="artwork-small-title"><Link href="/">{profile.personaName}</Link><span>»</span><strong>{section}</strong></div>
              <div className="artwork-small-filters">
                <div><span>Filter by game:</span><button type="button">Select a game <i /></button></div>
                <div><span>Show:</span><label><input type="radio" name={`${section}-show`} defaultChecked /><i />By {profile.personaName}</label><label><input type="radio" name={`${section}-show`} /><i />{profile.personaName}&apos;s Favorites</label></div>
              </div>
            </div>
          </div>
        </section>

        <nav className="artwork-section-tabs" aria-label="Community content">
          {tabs.map((tab) => <Link className={tab.label === section ? "active" : ""} href={tab.href} key={tab.label}>{tab.label}</Link>)}
        </nav>
      </div>

      {children}
    </main>
  );
}
