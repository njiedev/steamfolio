import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import test, { after, before } from "node:test";
import { steamfolioConfig } from "../steamfolio.config.ts";

const port = 43000 + (process.pid % 1000);
const origin = `http://127.0.0.1:${port}`;
let server;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

before(async () => {
  server = spawn(process.execPath, [".next/standalone/server.js"], {
    env: { ...process.env, HOSTNAME: "127.0.0.1", PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let serverOutput = "";
  server.stdout.on("data", (chunk) => { serverOutput += chunk; });
  server.stderr.on("data", (chunk) => { serverOutput += chunk; });
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Next server exited with ${server.exitCode}:\n${serverOutput}`);
    try {
      const response = await fetch(origin);
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Next server did not become ready");
});

after(() => {
  server?.kill("SIGTERM");
});

async function render(path = "/") {
  return fetch(`${origin}${path}`, { headers: { accept: "text/html" } });
}

test("server-renders the Steam profile shell from steamfolio.config.ts", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  const { personaName } = steamfolioConfig.profile;
  assert.match(html, new RegExp(`<title>Steam Community :: ${escapeRegex(personaName)}</title>`, "i"));
  assert.match(html, /STEAM/);
  assert.match(html, /Recent Activity/);
  assert.match(html, /GitHub Contributions/);
  assert.match(html, /Add Friend/);
  assert.match(html, /Projects/);
  assert.match(html, /Badges/);
  assert.match(html, /Subscribe to thread/);
});

test("server-renders the Projects library page", async () => {
  const response = await render("/projects");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, new RegExp(escapeRegex(steamfolioConfig.profile.personaName)));
  assert.match(html, /All Projects/);
  assert.match(html, /Wishlist/);
  assert.match(html, /Followed/);
  assert.match(html, /Find a project/);
  for (const project of steamfolioConfig.projects) {
    assert.match(html, new RegExp(escapeRegex(project.name)));
  }
});

test("server-renders the Badges page", async () => {
  const response = await render("/badges");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, new RegExp(escapeRegex(steamfolioConfig.profile.personaName)));
  assert.match(html, /Completed/);
  assert.match(html, /A - Z/);
  assert.match(html, /Rarity/);
  for (const badge of steamfolioConfig.badges) {
    assert.match(html, new RegExp(escapeRegex(badge.name)));
  }
});

test("server-renders Artwork and shared-files subpages", async () => {
  const { personaName } = steamfolioConfig.profile;
  for (const route of ["/artwork", "/screenshots", "/videos", "/workshop", "/merchandise", "/collections", "/guides"]) {
    const response = await render(route);
    assert.equal(response.status, 200, route);
    const html = await response.text();
    assert.match(html, new RegExp(escapeRegex(personaName)), route);
    assert.match(html, /Filter by game/, route);
  }
});

test("server-renders configured Guide detail pages", async () => {
  for (const guide of steamfolioConfig.guides) {
    const response = await render(`/guides/${guide.slug}`);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, new RegExp(escapeRegex(guide.title)));
    assert.match(html, /CREATED BY/);
    assert.match(html, /Guide Index/);
  }
});
