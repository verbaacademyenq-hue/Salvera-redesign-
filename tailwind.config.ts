import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { navy: "#1B2A5C", deep: "#0F1B45", forest: "#1E6B35", ink: "#475569", mist: "#F3F6F4", sage: "#E4EEE7" },
    fontFamily: { display: ["var(--font-display)", "Georgia", "serif"], body: ["var(--font-body)", "system-ui", "sans-serif"] },
    boxShadow: { card: "0 1px 2px rgba(15,27,69,.06), 0 8px 24px -12px rgba(15,27,69,.18)" },
  } },
  plugins: [],
} satisfies Config;
