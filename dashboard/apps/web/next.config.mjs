import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.join(__dirname, "../..");
const hasLocalNext = fs.existsSync(path.join(__dirname, "node_modules/next"));
const hasWorkspaceNext = fs.existsSync(path.join(workspaceRoot, "node_modules/next"));

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(!hasLocalNext && hasWorkspaceNext ? { outputFileTracingRoot: workspaceRoot } : {}),
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
