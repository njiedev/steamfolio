import { cp, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
const standalone = join(root, ".next", "standalone");

await rm(join(standalone, "public"), { recursive: true, force: true });
await mkdir(join(standalone, ".next"), { recursive: true });
await cp(join(root, "public"), join(standalone, "public"), { recursive: true });
await cp(join(root, ".next", "static"), join(standalone, ".next", "static"), {
  recursive: true,
});
