import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.join(__dirname, "../..");

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Let @vercel/next control tracing via NEXT_PRIVATE_OUTPUT_TRACE_ROOT on Vercel
  ...(process.env.VERCEL ? {} : { outputFileTracingRoot: workspaceRoot }),
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
