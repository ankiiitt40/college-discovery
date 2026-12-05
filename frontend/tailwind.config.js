/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ttp: {
          ivory: "#F7F5EF",     // Warm editorial canvas
          ink: "#172126",       // Sophisticated deep charcoal/ink
          forest: "#123C35",    // Rich deep forest green
          forestLight: "#1B544B",
          lime: "#D9F36D",      // Electric energetic lime accent
          red: "#E32636",       // TTP editorial red
          darkRed: "#C41E3A",
          sage: "#E4EDE6",      // Soft muted sage
          sageDark: "#C9D9CD",
          cream: "#FAF8F5",
          sand: "#EFECE4",
          border: "#E2DDD2",
          muted: "#6B7280",
        },
      },
      fontFamily: {
        serif: ['Newsreader', 'Georgia', 'serif'],
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 4px 20px -2px rgba(23, 33, 38, 0.05), 0 2px 6px -1px rgba(23, 33, 38, 0.03)',
        'card-hover': '0 20px 40px -4px rgba(23, 33, 38, 0.12), 0 8px 16px -2px rgba(23, 33, 38, 0.06)',
        'lime-glow': '0 0 30px rgba(217, 243, 109, 0.45)',
        'forest-elevated': '0 20px 40px -10px rgba(18, 60, 53, 0.35)',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        floatSubtle: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        marquee: 'marquee 38s linear infinite',
        float: 'floatSubtle 5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
