/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        coral: {
          50: '#FDF5F3',
          100: '#FCEBE7',
          200: '#F8D1C7',
          300: '#F3AC9E',
          400: '#F2856E',
          500: '#E8634A', // Primary brand color
          600: '#D1533B',
          700: '#B53F2A',
          800: '#8E3322',
          900: '#68261A',
        },
        surface: {
          light: '#FAFAF8',
          dark: '#141414',
          cardLight: '#FFFFFF',
          cardDark: '#1E1E1E',
          raisedLight: '#F5F3F0',
          raisedDark: '#262626',
          borderLight: '#E8E4DF',
          borderDark: '#2E2E2E'
        },
        heart: '#E53E3E',
      },
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
