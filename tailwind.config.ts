import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)", "ui-sans-serif", "sans-serif"],
        sans: ["var(--font-sans)", "ui-sans-serif", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        canvas: "#FAF8F5",
        surface: "#FFFFFF",
        rail: "#F2EFEA",
        "surface-hover": "#E9E4DC",
        ink: "#161412",
        muted: "#524E48",
        cobalt: {
          DEFAULT: "#1D4ED8",
          hover: "#1E40AF",
          soft: "#EFF6FF",
        },
        mint: {
          DEFAULT: "#15803D",
          soft: "#DCFCE7",
        },
      },
    },
  },
  plugins: [],
};

export default config;
