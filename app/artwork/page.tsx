"use client";

import { useEffect, useState } from "react";
import { steamfolioConfig } from "../../steamfolio.config";
import type { SteamfolioArtwork } from "../lib/config-types";
import { SteamSharedFilesShell } from "../SteamSharedFilesShell";

export default function ArtworkPage() {
  const { profile, artworks } = steamfolioConfig;
  const [selected, setSelected] = useState<SteamfolioArtwork | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    if (!selected) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSettingsOpen(false);
        setSelected(null);
      }
    };
    document.body.classList.add("artwork-modal-open");
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.classList.remove("artwork-modal-open");
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [selected]);

  return (
    <SteamSharedFilesShell section="Artwork">
      {artworks.length === 0 ? (
        <section className="sharedfiles-empty" aria-live="polite">
          {profile.personaName} has no artwork available for your viewing.
        </section>
      ) : (
        <section className="artwork-wall-shell">
          <div className="artwork-view-toolbar">
            <span>VIEWING</span>
            <button type="button">Image wall <i /></button>
            <button type="button">Newest first <i /></button>
          </div>
          <div className="artwork-wall">
            {artworks.map((artwork) => (
              <button className="artwork-tile" data-artwork-id={artwork.id} type="button" onClick={() => setSelected(artwork)} aria-haspopup="dialog" key={artwork.id}>
                <img className="artwork-tile-image" src={artwork.image} alt="" />
                <span className="artwork-tile-caption">“{artwork.title}”</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {selected && (
        <div className="artwork-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            setSettingsOpen(false);
            setSelected(null);
          }
        }}>
          <section className="artwork-modal" role="dialog" aria-modal="true" aria-label={`${selected.title} artwork`}>
            <header className="artwork-modal-bar">
              <a href={selected.url ?? `https://steamcommunity.com/sharedfiles/filedetails/?id=${selected.id}`} target="_blank" rel="noreferrer">{selected.url ?? `https://steamcommunity.com/sharedfiles/filedetails/?id=${selected.id}`}</a>
              <a className="artwork-modal-external" href={selected.url ?? `https://steamcommunity.com/sharedfiles/filedetails/?id=${selected.id}`} target="_blank" rel="noreferrer" aria-label="Open artwork details in a new tab"><img src="/steam-reference/artwork-modal-external.gif" alt="" /></a>
              <button type="button" aria-label="Close" onClick={() => { setSettingsOpen(false); setSelected(null); }}><img src="/steam-reference/artwork-modal-close.gif" alt="Close" /></button>
            </header>
            <div className="artwork-modal-body">
              <div className="artwork-modal-image-wrap">
                <a href={selected.image} target="_blank" rel="noreferrer">
                  <img className="artwork-modal-image" src={selected.image} alt={selected.title} />
                </a>
              </div>
              <aside className="artwork-modal-sidebar">
                <div className="artwork-modal-creators">
                  <a className="artwork-game-capsule" href="https://store.steampowered.com/app/767" target="_blank" rel="noreferrer"><img src="/steam-reference/steam-artwork-capsule.jpg" alt="Steam Artwork" /></a>
                  <a className="artwork-modal-author" href={profile.steamUrl} target="_blank" rel="noreferrer">
                    <span className="artwork-modal-author-avatar"><img src={profile.avatarSmall ?? profile.avatar} alt={profile.personaName} /></span>
                    <span><strong>{profile.personaName}</strong><small>{profile.status}</small></span>
                  </a>
                </div>
                <div className="artwork-modal-title-row">
                  <h1>{selected.title}</h1>
                  <div className="artwork-settings-wrap">
                    <button className={`artwork-settings-button${settingsOpen ? " open" : ""}`} type="button" aria-label="Artwork options" aria-expanded={settingsOpen} onClick={() => setSettingsOpen((open) => !open)}><i /></button>
                    {settingsOpen && <div className="artwork-settings-menu"><a href={selected.url ?? `https://steamcommunity.com/sharedfiles/filedetails/?id=${selected.id}`} target="_blank" rel="noreferrer">Share</a><button type="button">Favorite</button><button type="button">Follow</button><a href={selected.url ?? `https://steamcommunity.com/sharedfiles/filedetails/?id=${selected.id}`} target="_blank" rel="noreferrer">Report</a></div>}
                  </div>
                </div>
                {selected.description && <p className="artwork-modal-description">{selected.description}</p>}
                <div className="artwork-modal-actions"><button className="artwork-vote-up" type="button" aria-label="Rate up"><i /></button><button className="artwork-vote-down" type="button" aria-label="Rate down"><i /></button><button className="artwork-award" type="button"><img src="/steam-reference/guide-award-icon.svg" alt="" />Award</button></div>
                <a className="artwork-comment-link" href={selected.url ?? `https://steamcommunity.com/sharedfiles/filedetails/?id=${selected.id}`} target="_blank" rel="noreferrer">View comments &amp; details</a>
                <p className="artwork-tags">Tags: <a href="https://steamcommunity.com/app/767/images/" target="_blank" rel="noreferrer">Steam Artwork</a></p>
              </aside>
            </div>
          </section>
        </div>
      )}
    </SteamSharedFilesShell>
  );
}
