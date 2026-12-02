"use strict";
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const repoRoot = path.resolve(__dirname, "../../..");
const v2Entry = path.resolve(repoRoot, "backend/dist/index.js");

if (!fs.existsSync(v2Entry)) {
  console.log("[RenderBridge] backend/dist/index.js missing — building Travel View Hotel v2 backend...");
  execSync(
    "npm install --include=dev --workspace=@citystar/shared --workspace=@citystar/backend && npm run build:shared && npm run prisma:generate && npm run build:backend",
    { cwd: repoRoot, stdio: "inherit" }
  );
}

console.log("[RenderBridge] Booting Travel View Hotel v2 backend from", v2Entry);
require(v2Entry);
