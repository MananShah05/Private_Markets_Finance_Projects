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
      fontFamily: {
        serif: ['"Marsh Serif"', '"Source Serif 4"', "Georgia", "Cambria", '"Times New Roman"', "serif"],
        display: ['"Marsh Serif"', '"Source Serif 4"', "Georgia", "Cambria", '"Times New Roman"', "serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        surface: {
          DEFAULT: "#F4F6FB",
          dark: "#020824",
        },
        panel: {
          DEFAULT: "#FFFFFF",
          dark: "#07143A",
        },
        border: {
          DEFAULT: "#E2E8F0",
          dark: "#172759",
        },
        "brand-navy": "#000F47",
        "brand-cobalt": "#002D72",
        "brand-azure": "#00A3E0",
        "marsh-navy": "#000F47",
        "marsh-cobalt": "#002D72",
        "marsh-azure": "#00A3E0",
        "marsh-sky": "#60B4FF",
        marsh: {
          DEFAULT: "#000F47",
          navy: "#000F47",
          cobalt: "#002D72",
          azure: "#00A3E0",
          sky: "#60B4FF",
        },
        brand: {
          navy: "#000F47",
          cobalt: "#002D72",
          azure: "#00A3E0",
          slate: "#334155",
          lightNavy: "#07143A",
        },
        assetclass: {
          realestate: "#00A3E0",
          privateequity: "#0052B4",
          privatedebt: "#D97706",
          infrastructure: "#4F46E5",
        },
        accent: {
          DEFAULT: "#002D72",
          navy: "#000F47",
          cobalt: "#002D72",
          azure: "#00A3E0",
          hover: "#000F47",
          soft: "#EBF3FF",
          softDark: "#0B1E54",
        },
      },
      borderRadius: {
        xl2: "1rem",
      },
      boxShadow: {
        card: "0 1px 3px 0 rgba(0, 15, 71, 0.06), 0 1px 2px 0 rgba(0, 15, 71, 0.03)",
        cardHover: "0 12px 28px -6px rgba(0, 15, 71, 0.14), 0 8px 10px -6px rgba(0, 45, 114, 0.08)",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
      keyframes: {
        "pulse-fast": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.4" },
        },
      },
      animation: {
        "pulse-fast": "pulse-fast 0.8s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
  plugins: [],
};
export default config;
