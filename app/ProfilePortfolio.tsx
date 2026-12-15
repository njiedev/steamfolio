"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { steamfolioConfig } from "../steamfolio.config";

type GitHubActivity = {
  username: string;
  repositoriesUrl: string;
  starredUrl: string;
  pullRequestsUrl: string;
  contributionCalendar: null | {
    totalContributions: number;
    weeks: Array<{ contributionDays: Array<{ date: string; contributionCount: number; contributionLevel: string }> }>;
  };
  recentPushes: Array<{
    id: string;
    repository: string;
    repositoryUrl: string;
    branch: string;
    createdAt: string;
    commitCount: number;
    commits: Array<{ sha: string; message: string; url: string }>;
    isPrivate: boolean;
  }>;
  starredRepositories: Array<{
    name: string;
    fullName: string;
    url: string;
    description: string | null;
    language: string | null;
    stars: number;
    updatedAt: string;
  }>;
  calendarStale?: boolean;
};

type GitHubLoadState = "idle" | "loading" | "ready" | "stale" | "error";

const contributionClass: Record<string, string> = {
  NONE: "level-0",
  FIRST_QUARTILE: "level-1",
  SECOND_QUARTILE: "level-2",
  THIRD_QUARTILE: "level-3",
  FOURTH_QUARTILE: "level-4",
};

const projectArtworkByRepository: Record<string, { src: string; fit: "cover" | "contain" }> = Object.fromEntries(
  steamfolioConfig.projects
    .filter((project) => project.repositoryUrl && project.artwork)
    .map((project) => {
      const match = project.repositoryUrl!.match(/github\.com\/([^/]+\/[^/?#]+)/i);
      return match ? [match[1].toLowerCase(), { src: project.artwork!, fit: project.artworkFit ?? "cover" }] : null;
    })
    .filter((entry): entry is [string, { src: string; fit: "cover" | "contain" }] => entry !== null),
);

function contributionLabel(date: string, count: number) {
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
  return `${count} ${count === 1 ? "contribution" : "contributions"} on ${formattedDate}`;
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function recentMonthLabels(weeks?: Array<{ contributionDays: Array<{ date: string }> }>): string[] {
  const seen: string[] = [];
  if (weeks?.length) {
    for (const week of weeks) {
      const firstDate = week.contributionDays[0]?.date;
      if (!firstDate) continue;
      const month = MONTH_NAMES[Number(firstDate.slice(5, 7)) - 1];
      if (month && seen[seen.length - 1] !== month) seen.push(month);
    }
    if (seen.length >= 12) return seen.slice(-12);
  }
  const now = new Date();
  return Array.from({ length: 12 }, (_, idx) => MONTH_NAMES[(now.getUTCMonth() + idx + 1) % 12]);
}

function SteamButton({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return <button className="steam-action" type="button" onClick={onClick}><span>{children}</span></button>;
}

export function ProfilePortfolio() {
  const { profile, github: githubConfig, projects, badges, groups, friends, comments, artworks, counts } = steamfolioConfig;
  const ghUser = githubConfig.username.trim();

  const [aliasesOpen, setAliasesOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [friendAdded, setFriendAdded] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [github, setGithub] = useState<GitHubActivity | null>(null);
  const [githubLoadState, setGithubLoadState] = useState<GitHubLoadState>(ghUser ? "loading" : "idle");

  useEffect(() => {
    if (!ghUser) return;
    const controller = new AbortController();

    fetch("/api/github", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`GitHub unavailable (${response.status})`);
        return response.json() as Promise<GitHubActivity>;
      })
      .then((activity) => {
        setGithub(activity);
        if (activity.contributionCalendar) {
          setGithubLoadState(activity.calendarStale ? "stale" : "ready");
        } else {
          setGithubLoadState("error");
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setGithubLoadState("error");
        console.warn("GitHub activity could not be loaded.", error);
      });

    return () => controller.abort();
  }, [ghUser]);

  const contributionDays = github?.contributionCalendar?.weeks.flatMap((week) => week.contributionDays) ?? [];
  const monthLabels = recentMonthLabels(github?.contributionCalendar?.weeks);
  const contributionTotal = github?.contributionCalendar?.totalContributions;
  const contributionStatus = githubLoadState === "idle"
    ? "Set github.username in steamfolio.config.ts"
    : githubLoadState === "loading"
      ? "Loading contributions from GitHub"
      : githubLoadState === "error"
        ? "GitHub is temporarily unavailable"
        : githubLoadState === "stale"
          ? "Last successful GitHub update"
          : "Public contributions from GitHub";

  const projectsCount = counts?.projects ?? projects.length;
  const reviewsCount = counts?.reviews ?? 0;
  const artworkCount = counts?.artwork ?? artworks.length;
  const groupsCount = counts?.groups ?? groups.length;
  const friendsCount = counts?.friends ?? friends.length;

  return (
    <main className={`steam-page${profile.background.type === "none" ? " steam-page-no-bg" : ""}`}>
      {profile.background.type === "video" && (profile.background.webm || profile.background.mp4) && (
        <video className="profile-video" autoPlay muted loop playsInline poster={profile.background.poster}>
          {profile.background.webm && <source src={profile.background.webm} type="video/webm" />}
          {profile.background.mp4 && <source src={profile.background.mp4} type="video/mp4" />}
        </video>
      )}
      {profile.background.type === "image" && profile.background.image && (
        <img className="profile-bg-image" src={profile.background.image} alt="" aria-hidden="true" />
      )}

      <header className="steam-header">
        <div className="steam-header-inner">
          <a className="steam-logo" href="https://store.steampowered.com/" target="_blank" rel="noreferrer" aria-label="Steam home"><img src="/steam-reference/7f0579a063c73126.svg" alt="STEAM" /></a>
          <nav aria-label="Global Menu"><a href="https://store.steampowered.com/" target="_blank" rel="noreferrer">STORE</a><a className="selected" href="https://steamcommunity.com/" target="_blank" rel="noreferrer">COMMUNITY</a><a href="https://store.steampowered.com/about/" target="_blank" rel="noreferrer">ABOUT</a><a href="https://help.steampowered.com/" target="_blank" rel="noreferrer">SUPPORT</a></nav>
          <div className="steam-account"><a className="install-steam" href="https://store.steampowered.com/about/" target="_blank" rel="noreferrer"><span>Install Steam</span></a><a href="https://steamcommunity.com/login/home/" target="_blank" rel="noreferrer">sign in</a><i /> <a className="language" href="https://store.steampowered.com/account/languagepreferences/" target="_blank" rel="noreferrer">language</a></div>
        </div>
      </header>

      <div className="steam-profile" id="top">
        <section className="profile-header-bg">
          <div className="profile-header">
            <div className="profile-header-content">
              <div className="profile-avatar">
                <img className="avatar-image" src={profile.avatar} alt={`${profile.personaName} profile portrait`} />
                {profile.avatarFrame && <img className="avatar-frame" src={profile.avatarFrame} alt="" />}
              </div>

              <div className="profile-identity">
                <div className="profile-name-row">
                  <h1>{profile.personaName}</h1>
                  {profile.previousNames.length > 0 && (
                    <button type="button" aria-label="Show previous names" aria-expanded={aliasesOpen} onClick={() => setAliasesOpen((open) => !open)} />
                  )}
                </div>
                {aliasesOpen && profile.previousNames.length > 0 && (
                  <div className="alias-menu">
                    <p>This user has also played as:</p>
                    {profile.previousNames.map((alias) => <span key={alias}>{alias}</span>)}
                  </div>
                )}
                {profile.country && (
                  <p className="country">
                    {profile.countryFlag && <img src={profile.countryFlag} alt="" />} {profile.country}
                  </p>
                )}
                {profile.bio && <p className="summary">{profile.bio}</p>}
              </div>

              <div className="profile-badge-info">
                <div className="persona-level">Level <span>{profile.level}</span></div>
                {profile.favoriteBadge && (
                  <a className="favorite-badge" href={profile.favoriteBadge.url ?? "/badges"} target={profile.favoriteBadge.url?.startsWith("http") ? "_blank" : undefined} rel={profile.favoriteBadge.url?.startsWith("http") ? "noreferrer" : undefined}>
                    <img className="favorite-badge-icon" src={profile.favoriteBadge.icon} alt={profile.favoriteBadge.title} />
                    <p><strong>{profile.favoriteBadge.title}</strong><span>{profile.favoriteBadge.subtitle}</span></p>
                  </a>
                )}
                <div className="profile-actions">
                  <SteamButton onClick={() => setFriendAdded((added) => !added)}>{friendAdded ? "Friend Request Sent" : "Add Friend"}</SteamButton>
                  {profile.socials.length > 0 && (
                    <div className="more-action">
                      <SteamButton onClick={() => setMoreOpen((open) => !open)}>More... ▾</SteamButton>
                      {moreOpen && (
                        <div className="action-menu">
                          {profile.socials.map((social) => (
                            <a href={social.url} target="_blank" rel="noreferrer" key={social.label}>{social.label}</a>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="profile-content">
          <div className="profile-columns">
            <div className="profile-leftcol">
              <section className="recent-games">
                <header className="showcase-header"><span>Recent Activity</span><small>{contributionTotal === undefined ? "GitHub activity" : `${contributionTotal.toLocaleString()} contributions in the last year`}</small></header>
                <div className="recent-games-body">
                  <div className="github-calendar">
                    <div className="github-calendar-head">
                      <strong>GitHub Contributions</strong>
                      {ghUser && <a href={`https://github.com/${ghUser}`} target="_blank" rel="noreferrer">@{ghUser}</a>}
                    </div>
                    <div className="github-months">{monthLabels.map((month, idx) => <span key={`${month}-${idx}`}>{month}</span>)}</div>
                    <div className="github-grid" aria-label="GitHub contribution activity">{contributionDays.length ? contributionDays.map((day) => {
                      const label = contributionLabel(day.date, day.contributionCount);
                      return <button className={`contribution-day ${contributionClass[day.contributionLevel] ?? "level-0"}`} key={day.date} type="button" data-tooltip={label} aria-label={label} />;
                    }) : Array.from({ length: 371 }, (_, index) => <i className="level-0" key={index} />)}</div>
                    <div className="github-legend"><span>{contributionStatus}</span><div>Less <i /><i className="level-1" /><i className="level-2" /><i className="level-3" /><i className="level-4" /> More</div></div>
                  </div>
                  {(github?.recentPushes ?? []).map((push) => {
                    const projectArtwork = projectArtworkByRepository[push.repository.toLowerCase()] ?? {
                      src: `https://opengraph.githubassets.com/1/${push.repository}`,
                      fit: "cover" as const,
                    };
                    return <article className="recent-game" key={push.id}>
                      <div className="recent-game-content">
                        <div className="game-info">{push.isPrivate ? <span className="repo-art" aria-hidden="true"><strong>Private Repository</strong></span> : <img src={projectArtwork.src} alt={`${push.repository.split("/").at(-1)} project artwork`} style={{ objectFit: projectArtwork.fit, background: "#080b10" }} />}{push.isPrivate ? <span className="private-repository-name">Private Repository</span> : <a href={push.repositoryUrl} target="_blank" rel="noreferrer">{push.repository}</a>}<div className="game-stats"><span>{push.commitCount} {push.commitCount === 1 ? "commit" : "commits"}</span><span>{new Date(push.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })} · {push.branch}</span></div></div>
                        <div className="commit-row"><span>Latest Commit</span>{push.isPrivate ? <span className="private-commit">Private commit</span> : <a href={push.commits[0]?.url ?? push.repositoryUrl} target="_blank" rel="noreferrer"><b>{push.commits[0]?.sha ?? "view"}</b>{push.commits[0]?.message ?? `Pushed to ${push.repository}`}</a>}</div>
                      </div>
                    </article>;
                  })}
                  {ghUser && (
                    <div className="recent-links">
                      <span>View</span>
                      <a href={github?.repositoriesUrl ?? `https://github.com/${ghUser}?tab=repositories`} target="_blank" rel="noreferrer">All GitHub Repos</a>
                      <i>|</i>
                      <a href={github?.starredUrl ?? `https://github.com/${ghUser}?tab=stars`} target="_blank" rel="noreferrer">Starred</a>
                      <i>|</i>
                      <a href={github?.pullRequestsUrl ?? `https://github.com/pulls?q=is%3Apr+author%3A${ghUser}`} target="_blank" rel="noreferrer">Pull Requests</a>
                    </div>
                  )}
                </div>
              </section>

              <section className="profile-comments">
                <header className="showcase-header comments-header"><span>Comments</span><label><input type="checkbox" checked={subscribed} onChange={(event) => setSubscribed(event.target.checked)} /><i /> Subscribe to thread</label></header>
                <div className="comment-list">
                  {comments.length > 0 ? comments.map((comment) => (
                    <article className="comment" key={`${comment.name}-${comment.date}`}>
                      <img src={comment.avatar} alt="" />
                      <div>
                        <a href={comment.url} target="_blank" rel="noreferrer">{comment.name}</a>
                        <time>{comment.date}</time>
                        <p>{comment.text}</p>
                      </div>
                    </article>
                  )) : (
                    <p className="comments-empty">No comments yet.</p>
                  )}
                </div>
              </section>
            </div>

            <aside className="profile-rightcol">
              <section className="online-block"><h2>{profile.status}</h2></section>
              {badges.length > 0 && (
                <section className="badges-block">
                  <h3><Link href="/badges"><span className="badges-label">Badges</span><span className="badges-count">{badges.length}</span></Link></h3>
                  <div>
                    {badges.slice(0, 4).map((badge) => (
                      <a href={badge.url ?? "/badges"} target={badge.url?.startsWith("http") ? "_blank" : undefined} rel={badge.url?.startsWith("http") ? "noreferrer" : undefined} aria-label={badge.name} aria-describedby={`badge-tooltip-${badge.id}`} key={badge.id}>
                        <img src={badge.image} alt={badge.name} />
                        <span className="badge-tooltip" id={`badge-tooltip-${badge.id}`} role="tooltip"><strong>{badge.name}</strong><span>{badge.description}</span></span>
                      </a>
                    ))}
                  </div>
                </section>
              )}
              <section className="count-links">
                <Link href="/projects"><span>Projects</span><b>{projectsCount}</b></Link>
                <Link href="/guides"><span>Guides</span></Link>
                {reviewsCount > 0 && <a href="#reviews"><span>Reviews</span><b>{reviewsCount}</b></a>}
                <Link href="/artwork"><span>Artwork</span>{artworkCount > 0 && <b>{artworkCount}</b>}</Link>
              </section>
              {groups.length > 0 && (
                <section className="groups-block">
                  <h3>Groups <span>{groupsCount}</span></h3>
                  {groups.map((group, index) => (
                    <a className={index === 0 ? "primary-group" : "group"} href={group.url} target="_blank" rel="noreferrer" key={group.name}>
                      <img src={group.image} alt="" />
                      <p><strong>{group.name}</strong><small>{group.members}</small></p>
                    </a>
                  ))}
                </section>
              )}
              {friends.length > 0 && (
                <section className="friends-block">
                  <h3>Friends <span>{friendsCount}</span></h3>
                  {friends.map((friend) => (
                    <a className="friend" href={friend.url} target="_blank" rel="noreferrer" key={friend.name}>
                      <img src={friend.avatar} alt={friend.name} />
                      <p><strong>{friend.name}</strong><small className="is-online">{friend.status}</small></p>
                      <b>{friend.level}</b>
                    </a>
                  ))}
                </section>
              )}
            </aside>
          </div>
        </section>
      </div>

      <footer className="steam-footer"><div><div className="footer-brand"><a href="https://store.steampowered.com/" target="_blank" rel="noreferrer"><img src="/steam-reference/7f0579a063c73126.svg" alt="Steam" /></a><a href="https://www.valvesoftware.com/" target="_blank" rel="noreferrer"><img src="/steam-reference/4550867fbf2665ce.png" alt="Valve" /></a></div><p>Steamfolio open-source template inspired by Steam Community.<br />Not affiliated with Valve Corporation.</p></div><nav><strong>STEAM</strong><a href="https://store.steampowered.com/about/" target="_blank" rel="noreferrer">About Steam</a><a href="https://store.steampowered.com/subscriber_agreement/" target="_blank" rel="noreferrer">Steam SSA</a><a href="https://partner.steamgames.com/" target="_blank" rel="noreferrer">Steamworks</a><a href="https://store.steampowered.com/digitalgiftcards/" target="_blank" rel="noreferrer">Gift Cards</a></nav><nav><strong>VALVE</strong><a href="https://www.valvesoftware.com/" target="_blank" rel="noreferrer">About Valve</a><a href="https://www.valvesoftware.com/en/jobs" target="_blank" rel="noreferrer">Jobs</a><a href="https://store.steampowered.com/steamdeck/" target="_blank" rel="noreferrer">Hardware</a></nav><nav><strong>LEGAL</strong><a href="https://store.steampowered.com/privacy_agreement/" target="_blank" rel="noreferrer">Privacy</a><a href="https://help.steampowered.com/en/faqs/view/71A7-77AF-6DDA-4B41" target="_blank" rel="noreferrer">Accessibility</a><a href="https://store.steampowered.com/account/cookiepreferences/" target="_blank" rel="noreferrer">Cookies</a></nav><nav><strong>MORE</strong><a href="https://store.steampowered.com/about/" target="_blank" rel="noreferrer">Get Steam</a><a href="https://store.steampowered.com/mobile/" target="_blank" rel="noreferrer">Get Mobile Apps</a><a href="https://help.steampowered.com/" target="_blank" rel="noreferrer">Get Support</a></nav></footer>
    </main>
  );
}
