import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        rail: {
          blue: "#1A6FDB",
          "blue-dark": "#0057B3",
          "blue-light": "#EBF3FE",
          orange: "#F97316",
          "orange-light": "#FFF7ED",
          green: "#22C55E",
          "green-light": "#F0FDF4",
          surface: "#F8FAFC",
          card: "#FFFFFF",
          border: "#E2E8F0",
          "border-strong": "#CBD5E1",
          muted: "#64748B",
          dark: "#0F172A",
        }
      },
      borderRadius: {
        'control': '10px',
        'card': '16px',
        'panel': '20px',
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
        'floating': '0 12px 32px -4px rgba(0, 0, 0, 0.10)',
        'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      }
    },
  },
  plugins: [],
};

export default config;
