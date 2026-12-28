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
        serif: ["var(--font-serif)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        canvas: "#F7F5F0",
        surface: "#FFFFFF",
        sidebar: "#F0EDE6",
        "surface-hover": "#EAE6DC",
        ink: "#181613",
        muted: "#57534E",
        accent: {
          DEFAULT: "#B93D17",
          hover: "#9A3111",
          soft: "#FCECE7",
        },
      },
    },
  },
  plugins: [],
};

export default config;
