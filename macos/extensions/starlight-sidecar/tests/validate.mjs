import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const root = path.resolve(process.argv[2] || path.join(import.meta.dirname, ".."));
const manifestPath = path.join(root, "extension.json");
const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));

assert(manifest.schemaVersion === 1, "schemaVersion must be 1");
assert(manifest.id === "starlight-sidecar", "unexpected extension id");
assert(/^\d+\.\d+\.\d+$/.test(manifest.version), "version must be semver-like");
assert(manifest.protocol?.kind === "codex-dream-skin-sidecar", "unexpected protocol kind");
assert(manifest.protocol?.transport === "cdp-loopback-v1", "transport must be loopback CDP");
assert(manifest.protocol?.target === "app://-/index.html", "renderer target must be exact");
assert(Array.isArray(manifest.capabilities) && manifest.capabilities.includes("runtime.cleanup"), "runtime cleanup capability is required");

const referenced = [
  manifest.entrypoints?.style,
  manifest.entrypoints?.runtime,
  manifest.assets?.wallpaper,
  manifest.assets?.runtimeWallpaper,
  "runtime/loader.mjs",
  "scripts/common.sh",
  "scripts/install.sh",
  "scripts/start.sh",
  "scripts/verify.sh",
  "scripts/status.sh",
  "scripts/stop.sh",
  "scripts/uninstall.sh",
  "tests/validate.mjs",
  "package.sh",
  "Install Starlight Sidecar.command",
  "Uninstall Starlight Sidecar.command",
  "README.md",
  "NOTICE.md",
  "SKILL.md",
  "LICENSE",
];

for (const relative of referenced) {
  assert(typeof relative === "string" && relative && !path.isAbsolute(relative) && !relative.split(path.sep).includes(".."), `unsafe manifest path: ${relative}`);
  const file = path.resolve(root, relative);
  assert(file.startsWith(`${root}${path.sep}`), `path escapes package: ${relative}`);
  const stat = await fs.lstat(file);
  assert(!stat.isSymbolicLink(), `symbolic links are not allowed: ${relative}`);
  assert(stat.isFile() && stat.size > 0, `missing or empty file: ${relative}`);
}

const loader = await fs.readFile(path.join(root, "runtime/loader.mjs"), "utf8");
const runtime = await fs.readFile(path.join(root, manifest.entrypoints.runtime), "utf8");
const styles = await fs.readFile(path.join(root, manifest.entrypoints.style), "utf8");
const scripts = await Promise.all([
  "scripts/common.sh",
  "scripts/install.sh",
  "scripts/start.sh",
  "scripts/stop.sh",
  "scripts/uninstall.sh",
].map((relative) => fs.readFile(path.join(root, relative), "utf8")));
const publicText = await Promise.all([
  "extension.json",
  "README.md",
  "NOTICE.md",
  "SKILL.md",
  manifest.entrypoints.runtime,
  manifest.entrypoints.style,
  ...referenced.filter((relative) => relative.endsWith(".sh") || relative.endsWith(".command")),
].map((relative) => fs.readFile(path.join(root, relative), "utf8")));

assert(loader.includes("127.0.0.1"), "loader must bind its protocol to loopback");
assert(!loader.includes("0.0.0.0"), "loader must not use a wildcard host");
assert(loader.includes("Target.setDiscoverTargets"), "loader must use CDP target discovery events");
assert(runtime.includes("cleanup"), "runtime must expose cleanup");
assert(runtime.includes("requestAnimationFrame"), "runtime route updates must use frame scheduling");
assert(styles.includes("starlight-ds-extension"), "root extension selector is missing");
assert(![loader, runtime, ...scripts].some((text) => /app\.asar|codesign\s|defaults\s+write\s+com\.openai\.codex/i.test(text)), "package must not patch the app, code signature, or Codex preferences");
assert(!scripts.some((text) => /\/usr\/bin\/python3|(^|\s)eval(\s|$)|osascript/m.test(text)), "lifecycle scripts must not use Python, eval, or AppleScript");
assert(typeof manifest.ui?.brandName === "string" && manifest.ui.brandName.trim(), "ui.brandName is required");
assert(typeof manifest.ui?.headline === "string" && manifest.ui.headline.trim(), "ui.headline is required");
assert(scripts[0].includes(`EXTENSION_VERSION="${manifest.version}"`), "common.sh version must match the manifest");
assert(scripts[1].includes("--image"), "installer must support local artwork injection");
assert(!publicText.some((text) => /miku|hatsune|初音/i.test(text)), "public extension package contains character-specific branding");

const wallpaper = await fs.stat(path.join(root, manifest.assets.wallpaper));
assert(wallpaper.size <= 50 * 1024 * 1024, "wallpaper exceeds 50 MB");
const runtimeWallpaper = await fs.stat(path.join(root, manifest.assets.runtimeWallpaper));
assert(runtimeWallpaper.size <= 1024 * 1024, "runtime wallpaper must stay below 1 MB");

console.log(`Validated ${manifest.name} extension ${manifest.version}: ${referenced.length} required files, removable sidecar protocol.`);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
