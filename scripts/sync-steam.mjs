#!/usr/bin/env node
/**
 * Syncs a public Steam Community profile (and optional GitHub account) into
 * public/steam-assets/ and steamfolio.config.ts.
 *
 * Usage:
 *   npm run sync-steam -- https://steamcommunity.com/id/yourhandle
 *   npm run sync-steam -- https://steamcommunity.com/profiles/<steamid64> --github yourusername
 *   npm run sync-steam -- https://steamcommunity.com/id/yourhandle --dry-run
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, "public", "steam-assets");
const CONFIG_PATH = path.join(ROOT, "steamfolio.config.ts");

const USER_AGENT =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function parseArgs(argv) {
  const args = { steamInput: null, github: null, dryRun: false };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--github" || token === "-g") {
      args.github = argv[i + 1] ?? null;
      i += 1;
    } else if (token === "--dry-run") {
      args.dryRun = true;
    } else if (token === "--help" || token === "-h") {
      printUsage();
      process.exit(0);
    } else if (!token.startsWith("-") && !args.steamInput) {
      args.steamInput = token;
    }
  }
  return args;
}

function printUsage() {
  console.log(`Usage:
  npm run sync-steam -- <steam-profile-url> [--github <username>] [--dry-run]

Examples:
  npm run sync-steam -- https://steamcommunity.com/id/gabelogannewell
  npm run sync-steam -- 76561197960287930 --github octocat`);
}

function normalizeSteamUrl(input) {
  const trimmed = input.trim().replace(/\/+$/, "");
  if (/^https?:\/\/steamcommunity\.com\/(id|profiles)\/[^/?#]+/i.test(trimmed)) {
    return trimmed.match(/^https?:\/\/steamcommunity\.com\/(id|profiles)\/[^/?#]+/i)[0];
  }
  if (/^\d{17}$/.test(trimmed)) {
    return `https://steamcommunity.com/profiles/${trimmed}`;
  }
  if (/^[A-Za-z0-9_-]{2,64}$/.test(trimmed)) {
    return `https://steamcommunity.com/id/${trimmed}`;
  }
  throw new Error(
    `Could not parse Steam profile URL "${input}". Expected https://steamcommunity.com/id/<name> or https://steamcommunity.com/profiles/<steamid64>.`,
  );
}

function decodeHtml(str) {
  return str
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extFromUrl(url, fallback) {
  try {
    const pathname = new URL(url).pathname;
    const ext = path.extname(pathname).toLowerCase();
    if (ext && /^\.[a-z0-9]{2,5}$/.test(ext)) return ext;
  } catch {
    // ignore
  }
  return fallback;
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml" },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.text();
}

async function downloadAsset(url, baseName, fallbackExt, dryRun) {
  if (!url) return null;
  const ext = extFromUrl(url, fallbackExt);
  const fileName = `${baseName}${ext}`;
  const publicPath = `/steam-assets/${fileName}`;
  if (dryRun) return publicPath;

  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) {
    console.warn(`  ! Failed to download ${url} (${res.status})`);
    return null;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  await mkdir(ASSETS_DIR, { recursive: true });
  await writeFile(path.join(ASSETS_DIR, fileName), buf);
  return publicPath;
}

function parseSteamProfile(html, steamUrl) {
  if (/The specified profile could not be found/i.test(html)) {
    throw new Error(`Steam profile not found at ${steamUrl}`);
  }
  if (/This profile is private\./i.test(html)) {
    throw new Error(`Steam profile at ${steamUrl} is private. Make it public in Steam Privacy Settings and retry.`);
  }

  const personaName =
    decodeHtml(html.match(/<span class="actual_persona_name">([\s\S]*?)<\/span>/i)?.[1] ?? "") || "PlayerOne";

  const locationBlock = html.match(/<div class="header_location">([\s\S]*?)<\/div>/i)?.[1] ?? "";
  const countryFlagUrl = locationBlock.match(/<img[^>]*class="profile_flag"[^>]*src="([^"]+)"/i)?.[1] ?? null;
  const country = decodeHtml(locationBlock) || "";

  const rawBio = html.match(/<div class="profile_summary(?:\s+noexpand)?">([\s\S]*?)<\/div>/i)?.[1] ?? "";
  const bio = decodeHtml(rawBio).replace(/^No information given\.$/i, "");

  const levelMatch = html.match(/<div class="persona_name persona_level">[\s\S]*?<span class="friendPlayerLevelNum">(\d+)<\/span>/i);
  const level = levelMatch ? Number(levelMatch[1]) : 1;

  // Avatar & optional frame inside .playerAvatarAutoSizeInner
  const avatarInner = html.match(/<div class="playerAvatarAutoSizeInner">([\s\S]*?)<\/div>\s*<\/div>/i)?.[1] ?? "";
  const frameBlock = avatarInner.match(/<div class="profile_avatar_frame">([\s\S]*?)<\/div>/i)?.[1] ?? "";
  const avatarFrameUrl =
    frameBlock.match(/<img[^>]*src="([^"]+)"/i)?.[1] ??
    frameBlock.match(/<source[^>]*srcset="([^"]+)"/i)?.[1] ??
    null;

  const withoutFrame = avatarInner.replace(/<div class="profile_avatar_frame">[\s\S]*?<\/div>/i, "");
  const avatarUrl =
    withoutFrame.match(/<img[^>]*src="([^"]+)"/i)?.[1] ??
    withoutFrame.match(/<img[^>]*srcset="([^"\s,]+)"/i)?.[1] ??
    html.match(/<meta property="og:image" content="([^"]+)"/i)?.[1] ??
    null;

  // Animated or static background
  const videoBlock = html.match(/<div class="profile_animated_background">([\s\S]*?)<\/div>/i)?.[1] ?? "";
  let background = { type: "none" };
  if (videoBlock) {
    const posterUrl = videoBlock.match(/poster="([^"]+)"/i)?.[1] ?? null;
    const webmUrl = videoBlock.match(/<source[^>]*src="([^"]+\.webm[^"]*)"/i)?.[1] ?? null;
    const mp4Url = videoBlock.match(/<source[^>]*src="([^"]+\.mp4[^"]*)"/i)?.[1] ?? null;
    if (webmUrl || mp4Url) {
      background = { type: "video", webmUrl, mp4Url, posterUrl };
    }
  }
  if (background.type === "none") {
    const bgMatch = html.match(/has_profile_background[\s\S]{0,400}?background-image:\s*url\(\s*['"]?([^'")]+)['"]?\s*\)/i);
    if (bgMatch?.[1]) {
      background = { type: "image", imageUrl: bgMatch[1] };
    }
  }

  // Favorite badge (<a href="..." class="favorite_badge">...</a>)
  const favMatch = html.match(/<a[^>]*href="([^"]+)"[^>]*class="favorite_badge"[^>]*>([\s\S]*?)<\/a>/i)
    ?? html.match(/<a[^>]*class="favorite_badge"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
  let favoriteBadge = null;
  if (favMatch) {
    const url = favMatch[1] || `${steamUrl}/badges/`;
    const favBlock = favMatch[2];
    const iconUrl = favBlock.match(/<img[^>]*src="([^"]+)"/i)?.[1] ?? null;
    const title = decodeHtml(favBlock.match(/<div class="name[^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "");
    const subtitle = decodeHtml(favBlock.match(/<div class="xp">([\s\S]*?)<\/div>/i)?.[1] ?? "");
    if (title && iconUrl) {
      favoriteBadge = { title, subtitle: subtitle || "Steam Badge", iconUrl, url };
    }
  }

  // Right-column counts (Groups, Reviews, Artwork, Friends)
  const extractCount = (label) => {
    const re = new RegExp(
      `<span class="count_link_label">${label}<\\/span>[\\s\\S]{0,160}?<span class="profile_count_link_total">\\s*([\\d,]+)\\s*<\\/span>`,
      "i",
    );
    const m = html.match(re);
    return m ? Number(m[1].replace(/,/g, "")) : undefined;
  };
  const counts = {
    groups: extractCount("Groups"),
    reviews: extractCount("Reviews"),
    artwork: extractCount("Artwork"),
    friends: extractCount("Friends"),
  };

  // Top groups
  const groups = [];
  const groupsStart = html.indexOf("profile_group_links");
  const friendsStart = html.indexOf("profile_friend_links", groupsStart > 0 ? groupsStart : 0);
  const groupsSection =
    groupsStart >= 0
      ? html.slice(groupsStart, friendsStart > groupsStart ? friendsStart : groupsStart + 6000)
      : "";
  const groupCardRe =
    /<div class="profile_group(?:\s+profile_primary_group)?">[\s\S]*?<a[^>]*href="([^"]+)"[^>]*>\s*<img[^>]*src="([^"]+)"[\s\S]*?<a[^>]*class="whiteLink"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<div class="profile_group_membercount">([\s\S]*?)<\/div>/gi;
  let gm;
  while ((gm = groupCardRe.exec(groupsSection)) !== null && groups.length < 3) {
    groups.push({
      url: gm[1],
      imageUrl: gm[2],
      name: decodeHtml(gm[3]).replace(/\s+/g, " "),
      members: decodeHtml(gm[4]).replace(/\s+/g, " "),
    });
  }

  return {
    steamUrl,
    personaName,
    country,
    countryFlagUrl,
    bio,
    level,
    avatarUrl,
    avatarFrameUrl,
    background,
    favoriteBadge,
    counts,
    groups,
  };
}

async function fetchGitHubSeed(username) {
  if (!username) return null;
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "steamfolio-sync",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers }),
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&per_page=12`, { headers }),
    ]);
    const user = userRes.ok ? await userRes.json() : null;
    const repos = reposRes.ok ? await reposRes.json() : [];
    const ownRepos = Array.isArray(repos)
      ? repos
          .filter((r) => !r.fork && !r.archived)
          .slice(0, 6)
          .map((r) => ({
            name: r.name,
            description: r.description || `${r.language || "Software"} project on GitHub`,
            repositoryUrl: r.html_url,
            homepageUrl: r.homepage || null,
            commitTotal: null,
            artwork: `https://opengraph.githubassets.com/1/${r.full_name}`,
            artworkFit: "cover",
          }))
      : [];
    return { user, projects: ownRepos };
  } catch (err) {
    console.warn(`  ! GitHub fetch skipped (${err.message})`);
    return null;
  }
}

function buildConfigFile(config) {
  return `import type { SteamfolioConfig } from "./app/lib/config-types";

/**
 * Generated by \`npm run sync-steam\`.
 * Edit any field below to personalize your Steamfolio portfolio.
 */
export const steamfolioConfig: SteamfolioConfig = ${JSON.stringify(config, null, 2)};
`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.steamInput) {
    printUsage();
    process.exit(1);
  }

  const steamUrl = normalizeSteamUrl(args.steamInput);
  console.log(`Fetching Steam profile: ${steamUrl}`);
  const html = await fetchText(steamUrl);
  const parsed = parseSteamProfile(html, steamUrl);
  console.log(`  Persona: ${parsed.personaName} (Level ${parsed.level}${parsed.country ? `, ${parsed.country}` : ""})`);

  // Download Steam media locally into public/steam-assets/
  const avatarPath =
    (await downloadAsset(parsed.avatarUrl, "avatar", ".jpg", args.dryRun)) ?? "/steam-assets/avatar.svg";
  const avatarFramePath = await downloadAsset(parsed.avatarFrameUrl, "avatar-frame", ".png", args.dryRun);
  const countryFlagPath = await downloadAsset(parsed.countryFlagUrl, "country-flag", ".gif", args.dryRun);

  let backgroundConfig = { type: "none" };
  if (parsed.background.type === "video") {
    console.log("  Downloading animated Steam background...");
    const [webm, mp4, poster] = await Promise.all([
      downloadAsset(parsed.background.webmUrl, "background", ".webm", args.dryRun),
      downloadAsset(parsed.background.mp4Url, "background", ".mp4", args.dryRun),
      downloadAsset(parsed.background.posterUrl, "background-poster", ".jpg", args.dryRun),
    ]);
    backgroundConfig = {
      type: "video",
      ...(webm ? { webm } : {}),
      ...(mp4 ? { mp4 } : {}),
      ...(poster ? { poster } : {}),
    };
  } else if (parsed.background.type === "image") {
    console.log("  Downloading static Steam background...");
    const image = await downloadAsset(parsed.background.imageUrl, "background", ".jpg", args.dryRun);
    backgroundConfig = image ? { type: "image", image } : { type: "none" };
  }

  let favoriteBadge = null;
  if (parsed.favoriteBadge) {
    const icon = await downloadAsset(parsed.favoriteBadge.iconUrl, "favorite-badge", ".png", args.dryRun);
    if (icon) {
      favoriteBadge = {
        title: parsed.favoriteBadge.title,
        subtitle: parsed.favoriteBadge.subtitle,
        icon,
        url: parsed.favoriteBadge.url,
      };
    }
  }

  const groups = [];
  for (let i = 0; i < parsed.groups.length; i += 1) {
    const g = parsed.groups[i];
    const image = (await downloadAsset(g.imageUrl, `group-${i}`, ".jpg", args.dryRun)) ?? "/steam-assets/group-default.svg";
    groups.push({ name: g.name, members: g.members, image, url: g.url });
  }

  const ghSeed = args.github ? await fetchGitHubSeed(args.github) : null;
  const ghUser = args.github ?? "";
  const socials = [{ label: "Steam", url: steamUrl }];
  if (ghUser) socials.unshift({ label: "GitHub", url: `https://github.com/${ghUser}` });
  if (ghSeed?.user?.twitter_username) {
    socials.push({ label: "Twitter / X", url: `https://x.com/${ghSeed.user.twitter_username}` });
  }
  if (ghSeed?.user?.blog) {
    const blog = ghSeed.user.blog.startsWith("http") ? ghSeed.user.blog : `https://${ghSeed.user.blog}`;
    socials.push({ label: "Website", url: blog });
  }

  const bio = parsed.bio || ghSeed?.user?.bio || "Software engineer building tools and experiments.";
  const projects =
    ghSeed?.projects?.length
      ? ghSeed.projects
      : [
          {
            name: "My First Project",
            description: "Replace this entry in steamfolio.config.ts with your own project.",
            repositoryUrl: ghUser ? `https://github.com/${ghUser}` : "https://github.com",
            homepageUrl: null,
            commitTotal: null,
            artworkFit: "cover",
          },
        ];

  const ghProfileBase = ghUser ? `https://github.com/${ghUser}` : "https://github.com";
  const badges = [
    {
      id: "starstruck",
      name: "Starstruck",
      description: "Created a repository that has many stars",
      image: "https://github.githubassets.com/assets/starstruck-default--medium-dark-079b1929d8da.png",
      status: "GitHub Achievement",
      url: `${ghProfileBase}?achievement=starstruck&tab=achievements`,
      rarity: 5,
    },
    {
      id: "pull-shark",
      name: "Pull Shark",
      description: "Opened pull requests that were merged",
      image: "https://github.githubassets.com/assets/pull-shark-default-498c279a747d.png",
      status: "GitHub Achievement",
      url: `${ghProfileBase}?achievement=pull-shark&tab=achievements`,
      rarity: 4,
    },
    {
      id: "pair-extraordinaire",
      name: "Pair Extraordinaire",
      description: "Coauthored commits in merged pull requests",
      image: "https://github.githubassets.com/assets/pair-extraordinaire-default-579438a20e01.png",
      status: "GitHub Achievement",
      url: `${ghProfileBase}?achievement=pair-extraordinaire&tab=achievements`,
      rarity: 3,
    },
    {
      id: "quickdraw",
      name: "Quickdraw",
      description: "Closed an issue or pull request within five minutes",
      image: "https://github.githubassets.com/assets/quickdraw-default--medium-dark-477cc984c57a.png",
      status: "GitHub Achievement",
      url: `${ghProfileBase}?achievement=quickdraw&tab=achievements`,
      rarity: 2,
    },
  ];

  const config = {
    site: {
      url: "http://localhost:3000",
      description: bio,
    },
    profile: {
      steamUrl,
      personaName: parsed.personaName,
      previousNames: [],
      country: parsed.country,
      ...(countryFlagPath ? { countryFlag: countryFlagPath } : {}),
      bio,
      status: "Currently Online",
      level: parsed.level,
      xp: parsed.level * 100 + 200,
      xpToNextLevel: 200,
      avatar: avatarPath,
      avatarSmall: avatarPath,
      avatarFrame: avatarFramePath,
      background: backgroundConfig,
      favoriteBadge,
      socials,
    },
    github: {
      username: ghUser,
      maxRecentPushes: 3,
    },
    counts: {
      ...(parsed.counts.reviews !== undefined ? { reviews: parsed.counts.reviews } : { reviews: 0 }),
      ...(parsed.counts.groups !== undefined ? { groups: parsed.counts.groups } : {}),
    },
    projects,
    badges,
    groups: groups.length
      ? groups
      : [
          {
            name: "Open Source",
            members: "1,024 Members",
            image: "/steam-assets/group-default.svg",
            url: ghProfileBase,
          },
        ],
    friends: [],
    comments: [],
    artworks: [],
    guides: [],
  };

  if (args.dryRun) {
    console.log("\n--- DRY RUN OUTPUT ---");
    console.log(JSON.stringify(config, null, 2));
    return;
  }

  await writeFile(CONFIG_PATH, buildConfigFile(config), "utf8");
  console.log(`\nSynced Steam profile into ${CONFIG_PATH} and public/steam-assets/.`);
  console.log("Next steps:");
  console.log("  1. Review steamfolio.config.ts (projects, badges, friends, comments, guides)");
  console.log("  2. Run `npm run dev` to preview locally");
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
