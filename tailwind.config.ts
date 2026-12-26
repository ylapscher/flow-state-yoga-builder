import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const color = (name: string) => `hsl(var(--${name}) / <alpha-value>)`;
const pair = (name: string) => ({ DEFAULT: color(name), foreground: color(`${name}-foreground`) });

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ['"Figtree Variable"', "system-ui", "sans-serif"] },
      colors: {
        border: color("border"), input: color("input"), ring: color("ring"),
        background: color("background"), foreground: color("foreground"),
        primary: pair("primary"), secondary: pair("secondary"), destructive: pair("destructive"),
        muted: pair("muted"), accent: pair("accent"), card: pair("card"),
      },
      borderRadius: { lg: "var(--radius)", md: "calc(var(--radius) - 2px)", sm: "calc(var(--radius) - 4px)" },
      boxShadow: { card: "0 12px 40px -16px hsl(155 38% 20% / 0.35)" },
    },
  },
  plugins: [animate],
} satisfies Config;
