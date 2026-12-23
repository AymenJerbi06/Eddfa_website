// The site's preview on this computer: `next dev` on http://127.0.0.1:3001 in presentation mode (EDDFA_DEMO_MODE), its
// messages shown in the window and copied to dev-3001.log, and the site opened in the browser once it is ready.
// Started by dev-local-3001.cmd (and by « Preview EDDFA site.cmd » at the top of the project folder). Closing the window
// stops it. (18 December 2026: the former script sent every message to the log only, so a failure showed nothing.)
import { spawn, spawnSync } from "node:child_process";
import { createWriteStream, existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const next = join(root, "node_modules", "next", "dist", "bin", "next");
const site = "http://127.0.0.1:3001/fr";
const log = createWriteStream(join(root, "dev-3001.log"));
let opened = false;

function openBrowser() {
  if (opened) return;
  opened = true;
  const [command, args] = process.platform === "win32" ? ["cmd", ["/c", "start", "", site]] : process.platform === "darwin" ? ["open", [site]] : ["xdg-open", [site]];
  const opener = spawn(command, args, { stdio: "ignore", detached: true });
  opener.on("error", () => console.log(`Open ${site} in your browser.`));
  opener.unref();
}

function start(attempt) {
  const began = Date.now();
  const child = spawn(process.execPath, [next, "dev", "--hostname", "127.0.0.1", "--port", "3001"], { cwd: root, env: { ...process.env, EDDFA_DEMO_MODE: "true" } });
  const relay = chunk => {
    process.stdout.write(chunk);
    log.write(chunk);
    if (/Ready in|Local:\s+http/i.test(String(chunk))) openBrowser();
  };
  child.stdout.on("data", relay);
  child.stderr.on("data", relay);
  child.on("error", error => relay(`\nThe preview could not start: ${error.message}\n`));
  child.on("exit", code => {
    // Next.js can stop right after a one-time notice on its first start; a second start goes on.
    if (code && attempt === 1 && Date.now() - began < 60_000) {
      relay(`\nThe preview stopped (code ${code}). Starting it again...\n\n`);
      start(2);
      return;
    }
    log.end();
    process.exitCode = code ?? 0;
  });
}

if (!existsSync(next)) {
  console.error("Next.js is not installed in this folder yet: run « npm install » here first.");
  process.exit(1);
}
// An update of the site's packages (package.json asks for another Next.js than the one installed here) is installed first, so nobody has to
// type a command for it (22 December 2026: the security update to 16.4.6).
const version = (...path) => JSON.parse(readFileSync(join(root, ...path), "utf8"));
const asked = version("package.json").dependencies.next, here = version("node_modules", "next", "package.json").version;
if (/^\d/.test(asked) && asked !== here) {
  console.log(`Installing the site's update (Next.js ${here} to ${asked}). This takes a minute, once...`);
  const update = spawnSync("npm install --no-fund --no-audit", { cwd: root, stdio: "inherit", shell: true });
  if (update.status !== 0) console.log("\nThe update could not be installed. The preview starts with the packages already here.\n");
}
start(1);
