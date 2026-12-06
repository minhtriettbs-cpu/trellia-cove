/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.html", "./src/assets/js/**/*.js"],
  theme: {
    container: { center: true, padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2rem" }, screens: { "2xl": "1240px" } },
    extend: {
      colors: {
        moss: { 950: "#151E17", 900: "#1F2B22", 800: "#2A3A2E", 700: "#3A4D3F", 100: "#E4E9E1", 50: "#F0F2EC" },
        gold: { 300: "#E3CFA6", 400: "#D2B888", 500: "#C2A271", 600: "#A8864F", 700: "#86683A", 800: "#6E5430" },
        cream: { 50: "#FBF8F3", 100: "#F5EFE5", 200: "#EBE2D3" },
        ink: { DEFAULT: "#2A2A28", soft: "#55534E" },
        zalo: "#0068FF",
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', "Georgia", "serif"],
        sans: ['"Be Vietnam Pro"', "system-ui", "sans-serif"],
      },
      letterSpacing: { luxe: "0.28em" },
      keyframes: {
        ring: { "0%": { transform: "scale(1)", opacity: ".55" }, "100%": { transform: "scale(1.75)", opacity: "0" } },
        floatUp: { "0%": { opacity: "0", transform: "translateY(18px)" }, "100%": { opacity: "1", transform: "none" } },
      },
      animation: { ring: "ring 1.9s ease-out infinite", floatUp: "floatUp .9s ease both" },
    },
  },
  plugins: [],
};
