# Steamfolio

A developer portfolio template styled after a Steam Community profile, built with Next.js.

- Projects are shown as a games library
- GitHub contributions and recent pushes appear as Recent Activity
- Achievements and certifications are badges
- Long-form writing is published as guides
- Supports animated profile backgrounds and avatar frames

## Requirements

- Node.js 22.13 or newer
- npm

## Installation

```bash
git clone https://github.com/njiedev/steamfolio.git
cd steamfolio
npm install
npm run dev
```

The site runs at http://localhost:3000 with placeholder content.

To import your own Steam profile (avatar, frame, background, bio, level, favorite badge and groups) and seed projects from your GitHub repositories:

```bash
npm run sync-steam -- https://steamcommunity.com/id/<your-handle> --github <your-github-username>
```

Your Steam profile must be public. No Steam API key is needed. Add `--dry-run` to preview the result without writing files.

## Agent install

To have a coding agent (Claude Code, Codex, Cursor, etc.) do the setup, paste this prompt:

```text
Clone https://github.com/njiedev/steamfolio and run npm install.
Run npm run sync-steam -- <steam-profile-url> --github <github-username>.
Then follow AGENTS.md to finish steamfolio.config.ts and verify the build.
```

Replace the placeholders with your Steam profile URL and GitHub username. [`AGENTS.md`](./AGENTS.md) describes the project layout and the checks to run.

## Configuration

All content is defined in [`steamfolio.config.ts`](./steamfolio.config.ts):

| Key | Description |
| --- | --- |
| `site` | Site URL and meta description |
| `profile` | Name, aliases, bio, country, level, avatar, frame, background, favorite badge and social links |
| `github` | Username used for the contribution graph, recent pushes and starred repositories |
| `projects` | Project library (`/projects`) |
| `badges` | Achievements or certifications (`/badges`) |
| `groups`, `friends`, `comments` | Sidebar blocks and profile comments |
| `artworks` | Image gallery (`/artwork`) |
| `guides` | Articles (`/guides`) |

Assets downloaded by `sync-steam` are saved to `public/steam-assets/`.

### Private GitHub activity (optional)

By default only public GitHub activity is shown. To include private commit counts (dates and counts only, no repository names or messages), set a GitHub token:

```bash
cp .env.example .env.local
# set GITHUB_TOKEN in .env.local
```

The token is only read on the server. Do not prefix it with `NEXT_PUBLIC_`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run sync-steam` | Import a Steam profile into the config |
| `npm run build` | Production build (standalone output) |
| `npm start` | Serve the production build |
| `npm run typecheck` | Run TypeScript |
| `npm run lint` | Run ESLint |
| `npm test` | Build and run route smoke tests |

## Deployment

Deploy to Vercel by importing the repository, or run it on any Node.js 22+ host:

```bash
npm run build
npm start
```

## License

[MIT](./LICENSE)

Steamfolio is not affiliated with or endorsed by Valve Corporation. Steam and the Steam logo are trademarks of Valve Corporation.
