import { getGitHubActivity } from "../../lib/github-activity";

export const dynamic = "force-dynamic";

const SERVER_CACHE_TTL_MS = 30 * 60 * 1_000;
type Activity = Awaited<ReturnType<typeof getGitHubActivity>>;

let cachedActivity: { value: Activity; expiresAt: number } | null = null;
let pendingRefresh: Promise<Activity> | null = null;

async function getCachedGitHubActivity() {
  if (cachedActivity && Date.now() < cachedActivity.expiresAt) {
    return cachedActivity.value;
  }
  pendingRefresh ??= getGitHubActivity()
    .then((value) => {
      cachedActivity = { value, expiresAt: Date.now() + SERVER_CACHE_TTL_MS };
      return value;
    })
    .finally(() => {
      pendingRefresh = null;
    });
  return pendingRefresh;
}

export async function GET() {
  // Self-hosting has no CDN cache in front of this route. A shared in-process
  // cache keeps many portfolio visits from exhausting GitHub's public limit.
  const activity = await getCachedGitHubActivity();
  const cacheControl = activity.contributionCalendar
    ? activity.calendarStale
      ? "public, s-maxage=60, stale-while-revalidate=3600"
      : "public, s-maxage=600, stale-while-revalidate=3600"
    : "no-store";

  return Response.json(activity, {
    headers: {
      // GitHub activity is allowed to be slightly stale. CDN caching keeps one
      // portfolio visit from turning into one GitHub API request.
      "Cache-Control": cacheControl,
    },
  });
}
