import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: "#FAFAFA",
          dark: "#0B0D10",
        },
        panel: {
          DEFAULT: "#FFFFFF",
          dark: "#12151A",
        },
        border: {
          DEFAULT: "#E5E7EB",
          dark: "#1F2429",
        },
        assetclass: {
          realestate: "#0D9488", // teal
          privateequity: "#4F46E5", // indigo
          privatedebt: "#D97706", // amber
          infrastructure: "#7C3AED", // violet
        },
        accent: {
          DEFAULT: "#4F46E5",
          soft: "#EEF2FF",
        },
      },
      borderRadius: {
        xl2: "1rem",
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(16,24,40,0.04), 0 1px 3px 0 rgba(16,24,40,0.06)",
        cardHover: "0 4px 10px -2px rgba(16,24,40,0.08), 0 2px 6px -2px rgba(16,24,40,0.06)",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
    },
  },
  plugins: [],
};
export default config;
