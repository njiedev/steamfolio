import { steamfolioConfig } from "../../steamfolio.config";

const GITHUB_USER = steamfolioConfig.github.username.trim();
const MAX_RECENT_PUSHES = steamfolioConfig.github.maxRecentPushes ?? 3;
const MAX_COMMITS_PER_PUSH = 4;
const MAX_STARRED_REPOSITORIES = 20;
const GITHUB_REQUEST_TIMEOUT_MS = 8_000;
const GITHUB_RETRY_DELAYS_MS = [0, 300, 900];

const PORTFOLIO_REPOSITORIES = steamfolioConfig.projects
  .map((project) => {
    const match = project.repositoryUrl?.match(/github\.com\/([^/]+\/[^/?#]+)/i);
    if (!match) return null;
    return {
      projectName: project.name,
      fullName: match[1],
      fallbackHomepageUrl: project.homepageUrl ?? null,
      fallbackTotalCommits: project.commitTotal ?? null,
    };
  })
  .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

const githubHeaders = (token?: string): HeadersInit => ({
  Accept: "application/vnd.github+json",
  "User-Agent": "steamfolio",
  "X-GitHub-Api-Version": "2022-11-28",
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

export type ContributionLevel =
  | "NONE"
  | "FIRST_QUARTILE"
  | "SECOND_QUARTILE"
  | "THIRD_QUARTILE"
  | "FOURTH_QUARTILE";

export interface ContributionDay {
  date: string;
  contributionCount: number;
  contributionLevel: ContributionLevel;
  color: string;
}

export interface ContributionWeek {
  firstDay: string;
  contributionDays: ContributionDay[];
}

export interface ContributionCalendar {
  totalContributions: number;
  colors: string[];
  weeks: ContributionWeek[];
}

export interface RecentCommit {
  sha: string;
  message: string;
  url: string;
}

export interface RecentPush {
  id: string;
  repository: string;
  repositoryUrl: string;
  branch: string;
  createdAt: string;
  commitCount: number;
  commits: RecentCommit[];
  isPrivate: boolean;
}

export interface StarredRepository {
  name: string;
  fullName: string;
  url: string;
  description: string | null;
  language: string | null;
  stars: number;
  updatedAt: string;
  homepageUrl: string | null;
  ownerAvatarUrl: string;
  readmeArtworkUrl: string | null;
  socialPreviewUrl: string;
  artworkUrl: string;
}

export interface PortfolioRepository {
  projectName: string;
  fullName: string | null;
  repositoryUrl: string | null;
  homepageUrl: string | null;
  defaultBranch: string | null;
  totalCommits: number | null;
}

export interface GitHubActivity {
  username: string;
  profileUrl: string;
  repositoriesUrl: string;
  starredUrl: string;
  pullRequestsUrl: string;
  contributionCalendar: ContributionCalendar | null;
  recentPushes: RecentPush[];
  starredRepositories: StarredRepository[];
  portfolioRepositories: PortfolioRepository[];
  calendarRequiresToken: boolean;
  calendarStale: boolean;
  fetchedAt: string;
}

let lastSuccessfulContributionCalendar: ContributionCalendar | null = null;

interface GraphQLResponse {
  data?: {
    user?: {
      contributionsCollection: {
        contributionCalendar: ContributionCalendar;
      };
    } | null;
  };
  errors?: Array<{ message: string }>;
}

interface GitHubPushEvent {
  id: string;
  type: string;
  repo: { name: string };
  public: boolean;
  created_at: string;
  payload?: {
    ref?: string;
    head?: string;
    size?: number;
    commits?: Array<{
      sha: string;
      message: string;
      url: string;
    }>;
  };
}

interface GitHubCommitResponse {
  sha: string;
  html_url: string;
  commit?: { message?: string };
}

interface GitHubRepositoryResponse {
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  updated_at: string;
  homepage: string | null;
  default_branch: string;
  owner: { avatar_url: string };
}

const contributionLevels: ContributionLevel[] = [
  "NONE",
  "FIRST_QUARTILE",
  "SECOND_QUARTILE",
  "THIRD_QUARTILE",
  "FOURTH_QUARTILE",
];

const contributionColors = ["#161b22", "#0e4429", "#006d32", "#26a641", "#39d353"];

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function isRetryableStatus(status: number) {
  return status === 408 || status === 425 || status === 429 || status >= 500;
}

async function fetchWithRetry(input: string, init: RequestInit = {}): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 0; attempt < GITHUB_RETRY_DELAYS_MS.length; attempt += 1) {
    if (GITHUB_RETRY_DELAYS_MS[attempt]) await wait(GITHUB_RETRY_DELAYS_MS[attempt]);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), GITHUB_REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(input, { ...init, signal: controller.signal });
      if (!isRetryableStatus(response.status) || attempt === GITHUB_RETRY_DELAYS_MS.length - 1) return response;
      lastError = new Error(`GitHub request failed (${response.status})`);
    } catch (error) {
      lastError = error;
      if (attempt === GITHUB_RETRY_DELAYS_MS.length - 1) throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  throw lastError instanceof Error ? lastError : new Error("GitHub request failed");
}

function attribute(tag: string, name: string): string | null {
  return tag.match(new RegExp(`\\b${name}=["']([^"']+)["']`, "i"))?.[1] ?? null;
}

export function parsePublicContributionCalendar(html: string): ContributionCalendar {
  const tooltipCounts = new Map<string, number>();
  for (const match of html.matchAll(/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/gi)) {
    const target = attribute(match[1], "for");
    if (!target) continue;
    const text = match[2].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    const countMatch = text.match(/([\d,]+) contributions?/i);
    tooltipCounts.set(target, countMatch ? Number(countMatch[1].replaceAll(",", "")) : 0);
  }

  const cells = [...html.matchAll(/<td\b[^>]*class=["'][^"']*ContributionCalendar-day[^"']*["'][^>]*>/gi)]
    .map(([tag]) => {
      const date = attribute(tag, "data-date");
      const levelValue = attribute(tag, "data-level");
      const id = attribute(tag, "id");
      if (!date || levelValue === null) return null;
      const level = Number(levelValue);
      if (!Number.isInteger(level) || level < 0 || level > 4) return null;
      return {
        date,
        contributionCount: id ? tooltipCounts.get(id) ?? 0 : 0,
        contributionLevel: contributionLevels[level],
        color: contributionColors[level],
      } satisfies ContributionDay;
    })
    .filter((day): day is ContributionDay => day !== null)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (!cells.length) throw new Error("GitHub contribution calendar markup was unavailable");

  const grouped = new Map<string, ContributionDay[]>();
  for (const cell of cells) {
    const date = new Date(`${cell.date}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - date.getUTCDay());
    const firstDay = date.toISOString().slice(0, 10);
    const week = grouped.get(firstDay) ?? [];
    week.push(cell);
    grouped.set(firstDay, week);
  }

  return {
    totalContributions: cells.reduce((total, day) => total + day.contributionCount, 0),
    colors: contributionColors.slice(1),
    weeks: [...grouped.entries()].map(([firstDay, contributionDays]) => ({ firstDay, contributionDays })),
  };
}

async function fetchPublicContributionCalendar(): Promise<ContributionCalendar> {
  const response = await fetchWithRetry(`https://github.com/users/${GITHUB_USER}/contributions`, {
    headers: { "User-Agent": "steam-profile-github-activity" },
  });

  if (!response.ok) throw new Error(`GitHub contributions request failed (${response.status})`);

  return parsePublicContributionCalendar(await response.text());
}

async function fetchContributionCalendar(token: string): Promise<ContributionCalendar> {
  const response = await fetchWithRetry("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      ...githubHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: `
        query PortfolioContributionCalendar($login: String!) {
          user(login: $login) {
            contributionsCollection {
              contributionCalendar {
                totalContributions
                colors
                weeks {
                  firstDay
                  contributionDays {
                    date
                    contributionCount
                    contributionLevel
                    color
                  }
                }
              }
            }
          }
        }
      `,
      variables: { login: GITHUB_USER },
    }),
  });

  if (!response.ok) {
    throw new Error(`GitHub GraphQL request failed (${response.status})`);
  }

  const result = (await response.json()) as GraphQLResponse;
  const calendar = result.data?.user?.contributionsCollection.contributionCalendar;

  if (!calendar) {
    throw new Error(result.errors?.[0]?.message ?? "GitHub contribution calendar was unavailable");
  }

  return calendar;
}

async function fetchRecentPushes(token?: string): Promise<RecentPush[]> {
  const publicEventsUrl = `https://api.github.com/users/${encodeURIComponent(GITHUB_USER)}/events/public?per_page=100`;
  const authenticatedEventsUrl = `https://api.github.com/users/${encodeURIComponent(GITHUB_USER)}/events?per_page=100`;
  let response = await fetchWithRetry(token ? authenticatedEventsUrl : publicEventsUrl, {
    headers: githubHeaders(token),
  });

  // A missing, expired, or under-scoped token should not erase otherwise
  // public activity from the portfolio.
  if (!response.ok && token) {
    response = await fetchWithRetry(publicEventsUrl, { headers: githubHeaders() });
  }

  if (!response.ok) {
    throw new Error(`GitHub Events request failed (${response.status})`);
  }

  const events = (await response.json()) as GitHubPushEvent[];

  return Promise.all(events
    .filter((event) => event.type === "PushEvent")
    .slice(0, MAX_RECENT_PUSHES)
    .map(async (event) => {
      const isPrivate = !event.public;
      const commitCount = event.payload?.size ?? Math.max(event.payload?.commits?.length ?? 0, 1);

      // Match GitHub's own private-contribution behavior: reveal that work
      // happened, but never expose repository names, branches, commit hashes,
      // messages, or private URLs through the public API response.
      if (isPrivate) {
        return {
          id: event.id,
          repository: "Private Repository",
          repositoryUrl: `https://github.com/${GITHUB_USER}`,
          branch: "Private",
          createdAt: event.created_at,
          commitCount,
          commits: [],
          isPrivate: true,
        };
      }

      const commits = (event.payload?.commits ?? []).slice(-MAX_COMMITS_PER_PUSH).reverse();
      const repositoryUrl = `https://github.com/${event.repo.name}`;
      const head = event.payload?.head;

      if (!commits.length && head) {
        const commitResponse = await fetchWithRetry(`https://api.github.com/repos/${event.repo.name}/commits/${head}`, { headers: githubHeaders(token) });
        if (commitResponse.ok) {
          const commit = (await commitResponse.json()) as GitHubCommitResponse;
          commits.push({ sha: commit.sha, message: commit.commit?.message ?? `Commit ${head.slice(0, 7)}`, url: commit.html_url });
        } else {
          commits.push({ sha: head, message: `Commit ${head.slice(0, 7)}`, url: `${repositoryUrl}/commit/${head}` });
        }
      }

      return {
        id: event.id,
        repository: event.repo.name,
        repositoryUrl,
        branch: event.payload?.ref?.replace("refs/heads/", "") ?? "",
        createdAt: event.created_at,
        commitCount,
        commits: commits.map((commit) => ({
          sha: commit.sha.slice(0, 7),
          message: commit.message.split("\n", 1)[0],
          url: `${repositoryUrl}/commit/${commit.sha}`,
        })),
        isPrivate: false,
      };
    }));
}

function socialPreviewUrl(fullName: string): string {
  // GitHub serves its configured social preview here and generates a repository
  // card when a maintainer has not uploaded one.
  return `https://opengraph.githubassets.com/1/${fullName}`;
}

function resolveReadmeImageUrl(source: string, repository: GitHubRepositoryResponse): string | null {
  const cleaned = source.trim().replace(/^<|>$/g, "");
  if (!cleaned || cleaned.startsWith("data:")) return null;
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  if (cleaned.startsWith("//")) return `https:${cleaned}`;
  if (cleaned.startsWith("/")) {
    return `https://raw.githubusercontent.com/${repository.full_name}/${repository.default_branch}${cleaned}`;
  }

  const relativePath = cleaned.replace(/^\.\//, "");
  return `https://raw.githubusercontent.com/${repository.full_name}/${repository.default_branch}/${relativePath}`;
}

function extractReadmeArtwork(readme: string, repository: GitHubRepositoryResponse): string | null {
  const candidates = [
    ...[...readme.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)].map((match) => ({
      source: match[1],
      context: match[0],
    })),
    ...[...readme.matchAll(/!\[([^\]]*)\]\((?:<)?([^\s)>]+)(?:>)?(?:\s+["'][^"']*["'])?\)/g)].map((match) => ({
      source: match[2],
      context: `${match[1]} ${match[2]}`,
    })),
  ];

  const ranked = candidates
    .filter(({ source, context }) => !/(shields\.io|badge|actions\/workflows|codecov|coveralls|snyk|license\.svg|npmjs\.com\/badge)/i.test(`${source} ${context}`))
    .map((candidate, index) => {
      const text = `${candidate.context} ${candidate.source}`;
      const score =
        (/(logo|wordmark|brand|[-_/]mark(?:[._/-]|$))/i.test(text) ? 50 : 0) +
        (/(hero|banner|cover|preview)/i.test(text) ? 35 : 0) +
        (/(screenshot|demo)/i.test(text) ? 20 : 0) +
        (/github\.com\/user-attachments\/assets/i.test(candidate.source) ? 10 : 0) -
        index;
      return { ...candidate, score };
    })
    .sort((a, b) => b.score - a.score);

  // A README can contain diagrams, ads, or book covers that make poor project
  // artwork. Only prefer it when its surrounding text identifies it as brand,
  // showcase, or attachment imagery; otherwise use GitHub's social preview.
  return ranked[0] && ranked[0].score >= 10
    ? resolveReadmeImageUrl(ranked[0].source, repository)
    : null;
}

async function fetchReadmeArtwork(repository: GitHubRepositoryResponse, token?: string): Promise<string | null> {
  const response = await fetchWithRetry(`https://api.github.com/repos/${repository.full_name}/readme`, {
    headers: {
      ...githubHeaders(token),
      Accept: "application/vnd.github.raw+json",
    },
  });
  if (!response.ok) return null;
  return extractReadmeArtwork(await response.text(), repository);
}

function lastPageNumber(linkHeader: string | null): number | null {
  if (!linkHeader) return null;
  const lastLink = linkHeader.split(",").find((link) => /rel="last"/.test(link));
  const page = lastLink?.match(/[?&]page=(\d+)/)?.[1];
  return page ? Number(page) : null;
}

async function fetchCommitCount(fullName: string, defaultBranch: string, token?: string): Promise<number | null> {
  const response = await fetchWithRetry(
    `https://api.github.com/repos/${fullName}/commits?sha=${encodeURIComponent(defaultBranch)}&per_page=1`,
    { headers: githubHeaders(token) },
  );
  if (response.status === 409) return 0;
  if (!response.ok) return null;

  const lastPage = lastPageNumber(response.headers.get("link"));
  if (lastPage !== null) return lastPage;
  const commits = (await response.json()) as unknown[];
  return commits.length;
}

async function fetchPortfolioRepositories(token?: string): Promise<PortfolioRepository[]> {
  const response = await fetchWithRetry(
    `https://api.github.com/users/${encodeURIComponent(GITHUB_USER)}/repos?per_page=100&type=owner`,
    { headers: githubHeaders(token) },
  );
  const repositories = response.ok
    ? (await response.json()) as GitHubRepositoryResponse[]
    : [];
  const repositoryByName = new Map(repositories.map((repository) => [repository.full_name.toLowerCase(), repository]));

  return Promise.all(PORTFOLIO_REPOSITORIES.map(async (project) => {
    const repository = repositoryByName.get(project.fullName.toLowerCase());
    if (!repository) {
      return {
        projectName: project.projectName,
        fullName: project.fullName,
        repositoryUrl: `https://github.com/${project.fullName}`,
        homepageUrl: project.fallbackHomepageUrl,
        defaultBranch: null,
        totalCommits: project.fallbackTotalCommits,
      };
    }

    return {
      projectName: project.projectName,
      fullName: repository.full_name,
      repositoryUrl: repository.html_url,
      homepageUrl: repository.homepage?.trim() || project.fallbackHomepageUrl,
      defaultBranch: repository.default_branch,
      totalCommits: await fetchCommitCount(repository.full_name, repository.default_branch, token) ?? project.fallbackTotalCommits,
    };
  }));
}

async function fetchStarredRepositories(token?: string): Promise<StarredRepository[]> {
  const response = await fetchWithRetry(
    `https://api.github.com/users/${encodeURIComponent(GITHUB_USER)}/starred?per_page=${MAX_STARRED_REPOSITORIES}&sort=updated`,
    { headers: githubHeaders(token) },
  );

  if (!response.ok) throw new Error(`GitHub Starred request failed (${response.status})`);
  const repositories = (await response.json()) as GitHubRepositoryResponse[];
  return Promise.all(repositories.map(async (repository) => {
    // README discovery is intentionally token-only. Without authentication the
    // 20 extra requests would exhaust GitHub's public 60-request hourly limit;
    // the social preview remains a useful zero-request fallback.
    const readmeArtworkUrl = token ? await fetchReadmeArtwork(repository, token) : null;
    const previewUrl = socialPreviewUrl(repository.full_name);
    return {
      name: repository.name,
      fullName: repository.full_name,
      url: repository.html_url,
      description: repository.description,
      language: repository.language,
      stars: repository.stargazers_count,
      updatedAt: repository.updated_at,
      homepageUrl: repository.homepage?.trim() || null,
      ownerAvatarUrl: repository.owner.avatar_url,
      readmeArtworkUrl,
      socialPreviewUrl: previewUrl,
      artworkUrl: readmeArtworkUrl ?? previewUrl,
    };
  }));
}

export async function getGitHubActivity(): Promise<GitHubActivity> {
  if (!GITHUB_USER) {
    return {
      username: "",
      profileUrl: "https://github.com",
      repositoriesUrl: "https://github.com",
      starredUrl: "https://github.com",
      pullRequestsUrl: "https://github.com",
      contributionCalendar: null,
      recentPushes: [],
      starredRepositories: [],
      portfolioRepositories: [],
      calendarRequiresToken: false,
      calendarStale: false,
      fetchedAt: new Date().toISOString(),
    };
  }
  // GITHUB_TOKEN is read only in this server module. Never prefix it with
  // NEXT_PUBLIC_, include it in route output, or reference it from a client file.
  const token = process.env.GITHUB_TOKEN?.trim();
  const calendarRequest = token
    ? fetchContributionCalendar(token).catch(() => fetchPublicContributionCalendar())
    : fetchPublicContributionCalendar();
  const [calendarResult, pushesResult, starredResult, portfolioResult] = await Promise.allSettled([
    calendarRequest,
    fetchRecentPushes(token),
    fetchStarredRepositories(token),
    fetchPortfolioRepositories(token),
  ]);

  if (calendarResult.status === "fulfilled") {
    lastSuccessfulContributionCalendar = calendarResult.value;
  } else {
    console.warn("GitHub contribution calendar refresh failed; serving the last successful calendar when available.", calendarResult.reason);
  }

  const contributionCalendar = calendarResult.status === "fulfilled"
    ? calendarResult.value
    : lastSuccessfulContributionCalendar;

  return {
    username: GITHUB_USER,
    profileUrl: `https://github.com/${GITHUB_USER}`,
    repositoriesUrl: `https://github.com/${GITHUB_USER}?tab=repositories`,
    starredUrl: `https://github.com/${GITHUB_USER}?tab=stars`,
    pullRequestsUrl: `https://github.com/pulls?q=is%3Apr+author%3A${GITHUB_USER}`,
    contributionCalendar,
    recentPushes: pushesResult.status === "fulfilled" ? pushesResult.value : [],
    starredRepositories: starredResult.status === "fulfilled" ? starredResult.value : [],
    portfolioRepositories: portfolioResult.status === "fulfilled" ? portfolioResult.value : [],
    calendarRequiresToken: !token && calendarResult.status === "rejected",
    calendarStale: calendarResult.status === "rejected" && contributionCalendar !== null,
    fetchedAt: new Date().toISOString(),
  };
}
