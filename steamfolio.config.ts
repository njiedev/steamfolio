import type { SteamfolioConfig } from "./app/lib/config-types";

/**
 * Single source of truth for your Steamfolio portfolio.
 *
 * Run:
 *   npm run sync-steam -- https://steamcommunity.com/id/yourhandle --github yourusername
 *
 * Or ask your AI coding agent:
 *   "Here is my Steam profile <url> and GitHub <username>. Set up my Steamfolio."
 */
export const steamfolioConfig: SteamfolioConfig = {
  site: {
    url: "http://localhost:3000",
    description: "Developer portfolio styled 1:1 after a Steam Community profile.",
  },
  profile: {
    steamUrl: "https://steamcommunity.com/",
    personaName: "PlayerOne",
    previousNames: ["dev", "builder"],
    country: "United States",
    countryFlag: "/steam-reference/844fa0aa528a938e.gif",
    bio: "Software engineer building tools, web apps, and experiments.",
    status: "Currently Online",
    level: 20,
    xp: 3000,
    xpToNextLevel: 300,
    avatar: "/steam-assets/avatar.svg",
    avatarSmall: "/steam-assets/avatar.svg",
    avatarFrame: null,
    background: {
      type: "none",
    },
    favoriteBadge: {
      title: "Open Source Contributor",
      subtitle: "GitHub",
      icon: "https://github.githubassets.com/assets/starstruck-default--medium-dark-079b1929d8da.png",
      url: "https://github.com/octocat",
    },
    socials: [
      { label: "GitHub", url: "https://github.com/octocat" },
      { label: "Twitter / X", url: "https://x.com" },
    ],
  },
  github: {
    username: "octocat",
    maxRecentPushes: 3,
  },
  counts: {
    reviews: 0,
  },
  projects: [
    {
      name: "Steamfolio",
      description: "Developer portfolio built 1:1 in the style of a Steam Community profile.",
      repositoryUrl: "https://github.com/njiedev/steamfolio",
      homepageUrl: null,
      commitTotal: 42,
      artwork: "https://opengraph.githubassets.com/1/njiedev/steamfolio",
      artworkFit: "cover",
    },
    {
      name: "Example CLI",
      description: "Fast command-line workflow helper. Replace this with your own projects in steamfolio.config.ts.",
      repositoryUrl: "https://github.com/octocat/Hello-World",
      homepageUrl: null,
      commitTotal: 18,
      artwork: "https://opengraph.githubassets.com/1/octocat/Hello-World",
      artworkFit: "cover",
    },
  ],
  badges: [
    {
      id: "starstruck",
      name: "Starstruck",
      description: "Created a repository that has many stars",
      image: "https://github.githubassets.com/assets/starstruck-default--medium-dark-079b1929d8da.png",
      status: "GitHub Achievement",
      url: "https://github.com/octocat?achievement=starstruck&tab=achievements",
      rarity: 5,
    },
    {
      id: "pull-shark",
      name: "Pull Shark",
      description: "Opened pull requests that were merged",
      image: "https://github.githubassets.com/assets/pull-shark-default-498c279a747d.png",
      status: "GitHub Achievement",
      url: "https://github.com/octocat?achievement=pull-shark&tab=achievements",
      rarity: 4,
    },
    {
      id: "pair-extraordinaire",
      name: "Pair Extraordinaire",
      description: "Coauthored commits in merged pull requests",
      image: "https://github.githubassets.com/assets/pair-extraordinaire-default-579438a20e01.png",
      status: "GitHub Achievement",
      url: "https://github.com/octocat?achievement=pair-extraordinaire&tab=achievements",
      rarity: 3,
    },
    {
      id: "quickdraw",
      name: "Quickdraw",
      description: "Closed an issue or pull request within five minutes",
      image: "https://github.githubassets.com/assets/quickdraw-default--medium-dark-477cc984c57a.png",
      status: "GitHub Achievement",
      url: "https://github.com/octocat?achievement=quickdraw&tab=achievements",
      rarity: 2,
    },
  ],
  groups: [
    {
      name: "Open Source",
      members: "1,024 Members",
      image: "/steam-assets/group-default.svg",
      url: "https://github.com",
    },
  ],
  friends: [
    {
      name: "Teammate",
      status: "Online",
      level: "24",
      avatar: "/steam-assets/avatar.svg",
      url: "https://github.com",
    },
  ],
  comments: [
    {
      name: "Teammate",
      date: "1 Jan @ 12:00pm",
      text: "+rep clean code",
      avatar: "/steam-assets/avatar.svg",
      url: "https://github.com",
    },
  ],
  artworks: [],
  guides: [
    {
      slug: "getting-started",
      title: "Getting Started with Steamfolio",
      summary: "How to customize your Steam-styled developer portfolio.",
      createdAt: "2026",
      sections: [
        {
          id: "overview",
          title: "Overview",
          body: "Edit steamfolio.config.ts or run npm run sync-steam -- <your-steam-profile-url> to import your live Steam profile avatar, frame, background, bio, level, and groups.",
        },
        {
          id: "github",
          title: "GitHub Integration",
          body: "Set github.username in steamfolio.config.ts to display your live GitHub contribution heatmap and recent commits automatically. Add GITHUB_TOKEN in .env.local to include anonymized private commit counts.",
        },
      ],
    },
  ],
};
