// The site's preview on this computer: `next dev` on http://127.0.0.1:3001 in presentation mode (EDDFA_DEMO_MODE), its
// messages shown in the window and copied to dev-3001.log, and the site opened in the browser once it is ready.
// Started by dev-local-3001.cmd (and by « Preview EDDFA site.cmd » at the top of the project folder). Closing the window
// stops it. (18 December 2026: the former script sent every message to the log only, so a failure showed nothing.)
import { spawn, spawnSync } from "node:child_process";
import { createWriteStream, existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline/promises";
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
// When the site asks for another Next.js than the one installed here (package.json; 22 December 2026: the security update to
// 16.4.6), the window offers to install it, so nobody has to type a command. Nothing is downloaded without a yes: with no
// answer after half a minute the preview opens with what is already here.
const version = (...path) => JSON.parse(readFileSync(join(root, ...path), "utf8"));
const asked = version("package.json").dependencies.next, here = version("node_modules", "next", "package.json").version;
if (/^\d/.test(asked) && asked !== here && process.stdin.isTTY) {
  const window = createInterface({ input: process.stdin, output: process.stdout });
  console.log(`\nAn update is ready for this preview: Next.js ${here} to ${asked} (about 80 MB, from npmjs.org, only once).`);
  const answer = await window.question("Type y and press Enter to install it, or press Enter to open the preview without it: ", { signal: AbortSignal.timeout(30_000) }).catch(() => "");
  window.close();
  if (/^(y|o)/i.test(answer.trim())) {
    console.log("\nInstalling. This takes a minute...\n");
    const update = spawnSync("npm install --no-fund --no-audit", { cwd: root, stdio: "inherit", shell: true });
    if (update.status !== 0) console.log("\nThe update could not be installed. The preview opens with the packages already here.\n");
  } else console.log("\nOpening the preview without it.\n");
}
start(1);
