/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f4f7fa',
          100: '#e6edf4',
          200: '#c8d8e8',
          300: '#9ab8d1',
          400: '#6492b6',
          500: '#4175a0',
          600: '#305d85',
          700: '#284a6b',
          800: '#223d59',
          900: '#12233a',
          950: '#0a1626',
        },
        teal: {
          // Tailwind's teal palette already fits; keep defaults but ensure 600 is the action tone
        },
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
