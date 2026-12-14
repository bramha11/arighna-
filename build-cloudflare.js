// Builds the folder to upload to Cloudflare Pages:   node build-cloudflare.js
//
// 1. Rebuilds css/tailwind.css from the classes used in the pages (Tailwind 3.4.17).
// 2. Copies ONLY the public website files into "dist/". The server/ folder (code,
//    .env with the database password, uploaded resumes) is never copied, so it can
//    never be uploaded by mistake. Upload the "dist" folder, not the project folder.
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const ROOT = __dirname;
const OUT = path.join(ROOT, "dist");

const ROOT_FILES = ["robots.txt", "sitemap.xml", "agents.txt", "_headers"];
const FOLDERS = ["css", "js", "assets"];
const SKIP_PAGES = []; // pages to leave out of the upload, e.g. ["test.html"]
const SKIP_FILES = ["css/tailwind.input.css"]; // build sources, not needed online

// 1. Tailwind CSS
try {
  execSync("npx --yes tailwindcss@3.4.17 -c tailwind.config.js -i css/tailwind.input.css -o css/tailwind.css --minify", { cwd: ROOT, stdio: "pipe" });
  console.log("css/tailwind.css rebuilt");
} catch (e) {
  if (!fs.existsSync(path.join(ROOT, "css/tailwind.css"))) throw new Error("Could not build css/tailwind.css: " + e.message);
  console.warn("WARNING: could not rebuild css/tailwind.css (offline?). Using the existing file.");
}

// 2. Copy public files
fs.rmSync(OUT, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); // retries: OneDrive may briefly lock files
fs.mkdirSync(OUT);

let count = 0, bytes = 0;
const copy = (from, to) => {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  count++; bytes += fs.statSync(from).size;
};
const copyDir = (dir) => {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (e.name.startsWith(".")) continue;
    const rel = path.join(dir, e.name);
    if (SKIP_FILES.includes(rel.split(path.sep).join("/"))) continue;
    if (e.isDirectory()) copyDir(rel);
    else copy(path.join(ROOT, rel), path.join(OUT, rel));
  }
};

for (const f of fs.readdirSync(ROOT)) {
  if (f.endsWith(".html") && !SKIP_PAGES.includes(f)) copy(path.join(ROOT, f), path.join(OUT, f));
}
for (const f of ROOT_FILES) copy(path.join(ROOT, f), path.join(OUT, f));
for (const d of FOLDERS) copyDir(d);

console.log(`dist/ ready: ${count} files, ${(bytes / 1048576).toFixed(1)} MB`);
console.log("Upload the dist folder to Cloudflare Pages (Workers & Pages > Create > Pages > Upload assets).");
