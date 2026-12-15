"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { steamfolioConfig } from "../../steamfolio.config";
import type { SteamfolioProject } from "../lib/config-types";

type Tab = "all" | "wishlist" | "followed";

type GitHubActivity = {
  starredRepositories: Array<{
    name: string;
    fullName: string;
    url: string;
    description: string | null;
    language: string | null;
    stars: number;
    updatedAt: string;
    homepageUrl?: string | null;
    homepage?: string | null;
    artworkUrl?: string | null;
    artwork?: string | null;
    readmeArtworkUrl?: string | null;
    socialPreviewUrl?: string | null;
    commitTotal?: number | null;
    totalCommits?: number | null;
  }>;
  portfolioRepositories?: Array<{
    projectName: string;
    repositoryUrl?: string | null;
    homepageUrl?: string | null;
    homepage?: string | null;
    totalCommits?: number | null;
    commitTotal?: number | null;
  }>;
};

const tabs: Array<{ id: Tab; label: string }> = [
  { id: "all", label: "All Projects" },
  { id: "wishlist", label: "Wishlist" },
  { id: "followed", label: "Followed" },
];

export default function ProjectsPage() {
  const { profile, projects: projectCatalog } = steamfolioConfig;
  const [activeTab, setActiveTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"activity" | "name">("activity");
  const [github, setGithub] = useState<GitHubActivity | null>(null);

  useEffect(() => {
    if (!steamfolioConfig.github.username.trim()) return;
    const controller = new AbortController();
    fetch("/api/github", { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("GitHub unavailable")))
      .then((activity: GitHubActivity) => setGithub(activity))
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const projects = useMemo<SteamfolioProject[]>(() => {
    const repositoryDetails = new Map((github?.portfolioRepositories ?? []).map((repository) => [repository.projectName, repository]));
    return projectCatalog.map((project) => {
      const repository = repositoryDetails.get(project.name);
      return {
        ...project,
        repositoryUrl: repository?.repositoryUrl ?? project.repositoryUrl,
        homepageUrl: repository?.homepageUrl ?? repository?.homepage ?? project.homepageUrl ?? null,
        commitTotal: repository?.totalCommits ?? repository?.commitTotal ?? project.commitTotal ?? null,
      };
    });
  }, [github, projectCatalog]);

  const followed = useMemo<SteamfolioProject[]>(() => (github?.starredRepositories ?? []).map((repository) => ({
    name: repository.fullName,
    description: repository.description ?? "Starred GitHub repository",
    repositoryUrl: repository.url,
    homepageUrl: repository.homepageUrl ?? repository.homepage ?? null,
    commitTotal: repository.commitTotal ?? repository.totalCommits ?? null,
    artwork: repository.artworkUrl ?? repository.artwork ?? repository.readmeArtworkUrl ?? repository.socialPreviewUrl ?? undefined,
    artworkFit: "cover",
  })), [github]);

  const visibleItems = useMemo(() => {
    const activeItems = activeTab === "all" ? projects : activeTab === "followed" ? followed : [];
    const filtered = activeItems.filter((item) => `${item.name} ${item.description}`.toLowerCase().includes(query.toLowerCase()));
    return sort === "name" ? [...filtered].sort((a, b) => a.name.localeCompare(b.name)) : filtered;
  }, [activeTab, followed, projects, query, sort]);

  const counts: Record<Tab, number | null> = { all: projects.length, wishlist: 0, followed: github ? followed.length : null };

  return (
    <main className="library-page">
      <header className="steam-header library-header">
        <div className="steam-header-inner">
          <Link className="steam-logo" href="/" aria-label="Steam home"><img src="/steam-reference/7f0579a063c73126.svg" alt="STEAM" /></Link>
          <nav aria-label="Global Menu"><a href="https://store.steampowered.com/" target="_blank" rel="noreferrer">STORE</a><Link className="selected" href="/">COMMUNITY</Link><a href="https://store.steampowered.com/about/" target="_blank" rel="noreferrer">ABOUT</a><a href="https://help.steampowered.com/" target="_blank" rel="noreferrer">SUPPORT</a></nav>
          <div className="steam-account"><a className="install-steam" href="https://store.steampowered.com/about/" target="_blank" rel="noreferrer"><span>Install Steam</span></a><a href="https://steamcommunity.com/login/home/" target="_blank" rel="noreferrer">sign in</a><i /><a className="language" href="https://store.steampowered.com/account/languagepreferences/" target="_blank" rel="noreferrer">language</a></div>
        </div>
      </header>

      <div className="library-shell">
        <div className="library-profile-strip"><img src={profile.avatarSmall ?? profile.avatar} alt={profile.personaName} /><Link href="/">{profile.personaName}</Link><span>»</span><strong>Projects</strong></div>

        <nav className="library-tabs" aria-label="Project categories">
          {tabs.map((tab) => <button className={activeTab === tab.id ? "active" : ""} type="button" onClick={() => setActiveTab(tab.id)} key={tab.id}>{tab.label}{counts[tab.id] !== null && <b>{counts[tab.id]}</b>}</button>)}
        </nav>

        <section className="library-toolbar">
          <label className="library-search"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a project" aria-label="Find a project" /><span>⌕</span></label>
          <div className="library-sort"><span>Sort by</span><button className={sort === "activity" ? "active" : ""} onClick={() => setSort("activity")} type="button">Activity</button><button className={sort === "name" ? "active" : ""} onClick={() => setSort("name")} type="button">Name</button></div>
        </section>

        <section className="library-list">
          {visibleItems.length ? visibleItems.map((item) => (
            <article className={`library-game ${item.artwork ? "" : "no-artwork"}`} key={`${activeTab}-${item.name}`}>
              {item.artwork ? <div className="library-game-art library-real-art"><img src={item.artwork} alt={`${item.name} logo`} style={{ objectFit: item.artworkFit ?? "cover" }} /></div> : <div className="library-game-art library-placeholder"><span>ARTWORK PLACEHOLDER</span><strong>{item.name}</strong></div>}
              <div className="library-game-info">
                <h2>{item.homepageUrl ? <a href={item.homepageUrl} target="_blank" rel="noreferrer">{item.name}</a> : item.name}</h2>
                <p className="library-description">{item.description}</p>
                <div className="library-commit-stat"><span>TOTAL COMMITS</span><strong>{item.commitTotal === null || item.commitTotal === undefined ? "—" : item.commitTotal.toLocaleString()}</strong></div>
                <div className="library-row-actions">
                  <details className="library-content-menu">
                    <summary>Project Content <span aria-hidden="true">▾</span></summary>
                    <div role="menu">
                      {item.repositoryUrl && <a role="menuitem" href={item.repositoryUrl} target="_blank" rel="noreferrer">GitHub Repository</a>}
                      {item.homepageUrl && <a role="menuitem" href={item.homepageUrl} target="_blank" rel="noreferrer">Live Website</a>}
                      {item.videoUrl && <a role="menuitem" href={item.videoUrl} target="_blank" rel="noreferrer">YouTube Video</a>}
                    </div>
                  </details>
                </div>
              </div>
              <button className="library-more" type="button" aria-label={`More options for ${item.name}`}>•••</button>
            </article>
          )) : <div className="library-empty"><strong>{activeTab === "wishlist" ? "Your wishlist is empty." : "No projects found."}</strong><span>{activeTab === "wishlist" ? "Projects you save for later will appear here." : "GitHub activity will appear here when available."}</span></div>}
        </section>
      </div>
    </main>
  );
}
