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
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        canvas: "#F8F9FA",
        surface: "#FFFFFF",
        sidebar: "#F3F4F6",
        "surface-hover": "#E5E7EB",
        ink: "#111827",
        muted: "#4B5563",
        accent: {
          DEFAULT: "#111827",
          hover: "#1F2937",
          soft: "#EFF6FF",
          link: "#1D4ED8",
        },
      },
    },
  },
  plugins: [],
};

export default config;
