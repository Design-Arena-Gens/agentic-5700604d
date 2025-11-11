import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        midnight: "#0f172a",
        lagoon: "#0ea5e9",
        blush: "#f472b6",
        lime: "#84cc16"
      },
      boxShadow: {
        glow: "0 20px 45px -20px rgba(14, 165, 233, 0.45)"
      }
    }
  },
  plugins: []
};

export default config;
