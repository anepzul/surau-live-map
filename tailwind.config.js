/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
      },
      colors: {
        sand: {
          50: '#FAF8F4',
          100: '#F3EFE6',
          200: '#E5DEC9',
        },
        courtyard: {
          700: '#0F5C48',
          800: '#0B4637',
          900: '#073126',
        },
      },
    },
  },
  plugins: [],
};
