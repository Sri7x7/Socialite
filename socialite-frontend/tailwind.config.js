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
        // 10% Brand Accent — Coral warmth + Heart red
        coral: {
          50: '#FDF5F3',
          100: '#FCEBE7',
          200: '#F8D1C7',
          300: '#F3AC9E',
          400: '#F2856E',
          500: '#E8634A', // Large display / icon mark
          600: '#D1533B', // >= 4.5:1 WCAG AA contrast with white text
          700: '#B53F2A',
          800: '#8E3322',
          900: '#68261A',
          950: '#3D150E',
        },
        // 30% Calm Secondary — Slate Indigo tones
        calm: {
          50: '#F1F5F9',
          100: '#E2E8F0',
          200: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
          700: '#334155',
          800: '#1E293B',
          900: '#0F172A',
        },
        // 60% Neutral Surface tokens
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
