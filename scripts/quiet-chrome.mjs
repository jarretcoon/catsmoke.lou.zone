// Runs after every install of packages, on Windows only. A Chrome with a fresh profile tries to sign in to Windows with an empty password at its start, to see
// whether the account has one (chromium issue 541310282). Windows counts that as a bad try, and ten test browsers in ten minutes lock the owner out of the PC.
// Playwright gives each test browser a fresh profile: this makes it write the profile's own note that the check has been done, so Chrome never tries.
import fs from 'node:fs';

const FILE = new URL('../node_modules/playwright-core/lib/coreBundle.js', import.meta.url);
const AT = /^([ \t]*)await this\.prepareUserDataDir\(options, userDataDir\);/m;
const SEED = `if (process.platform === "win32") { try { const seedFs = require("fs"), seed = require("path").join(userDataDir, "Local State"); if (!seedFs.existsSync(seed)) seedFs.writeFileSync(seed, JSON.stringify({ password_manager: { os_password_blank: false, os_password_last_changed: "9223372036854775807" } })); } catch {} }`;

if (process.platform === 'win32' && fs.existsSync(FILE)) {
  const text = fs.readFileSync(FILE, 'utf8');
  if (!text.includes('os_password_last_changed')) {
    if (AT.test(text)) fs.writeFileSync(FILE, text.replace(AT, (line, indent) => `${indent}${SEED}\n${line}`));
    else console.warn('quiet-chrome: playwright-core has changed. Its test browsers can lock you out of Windows: see scripts/quiet-chrome.mjs before you start any.');
  }
}
