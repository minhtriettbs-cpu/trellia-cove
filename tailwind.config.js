/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.html", "./src/assets/js/**/*.js"],
  theme: {
    container: { center: true, padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2rem" }, screens: { "2xl": "1240px" } },
    extend: {
      colors: {
        moss: { 950: "#062B19", 900: "#0C3F26", 800: "#125735", 700: "#1E6B46", 100: "#E3EDE6", 50: "#EFF5F0" },
        gold: { 300: "#E4CFA8", 400: "#D1B07C", 500: "#BC955D", 600: "#A37B4A", 700: "#7F5E35", 800: "#634929" },
        cream: { 50: "#FAF7F1", 100: "#F3EDE2", 200: "#E6DCCB" },
        ink: { DEFAULT: "#1F2A24", soft: "#4E5A53" },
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
