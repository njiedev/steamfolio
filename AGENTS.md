# AGENTS.md

Steamfolio is a Next.js developer portfolio template styled after a Steam Community profile.

## Layout

- `steamfolio.config.ts`: all user content (profile, GitHub username, projects, badges, groups, friends, comments, artwork, guides).
- `public/steam-assets/`: user assets downloaded from Steam or added by hand.
- `public/steam-reference/`: shared Steam UI images. Do not delete.
- `scripts/sync-steam.mjs`: dependency-free CLI that imports a public Steam profile (and optionally GitHub repos) into `public/steam-assets/` and `steamfolio.config.ts`.

## Setting up a portfolio

1. Run `npm run sync-steam -- <steam-profile-url> [--github <github-username>]`.
2. Edit `steamfolio.config.ts` to fill in bio, projects, links, badges, friends, comments, artwork and guides from what the user provides.
3. Keep `app/globals.css` and the Steam layout unchanged unless the user asks for a restyle. Do not hardcode user-specific values in `app/`, and never commit `.env.local` or tokens.
4. Verify with `npm run typecheck && npm run lint && npm test`.
