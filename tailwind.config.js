/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#f1f7f3',
          100: '#dcebe2',
          200: '#b8d7c5',
          500: '#2d6a4f',
          600: '#245840',
          700: '#1b4332',
          800: '#163829',
          900: '#0f281d',
        },
      },
    },
  },
  plugins: [],
};