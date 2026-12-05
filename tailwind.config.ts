import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        forest: "#1f4d3a",
        leaf: "#668a5b",
        orangegko: "#f47b20",
        cream: "#fbfaf5",
      },
      boxShadow: {
        soft: "0 20px 50px -24px rgba(31, 77, 58, 0.22)",
      },
    },
  },
  plugins: [],
} satisfies Config;
