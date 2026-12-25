import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172721",
        pine: "#185b48",
        mint: "#e6f3ed",
        sand: "#f5f6f3",
      },
    },
  },
  plugins: [],
} satisfies Config;
