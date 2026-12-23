/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/renderer/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        studio: {
          accent: '#F59E0B',
          accentHover: '#FBBF24',
          accentDim: '#78350F',
          bg: '#0B0B0B',
          surface: '#141414',
          card: '#1B1B1B',
          cardHover: '#222222',
          border: '#2B2B2B',
          borderLight: '#383838',
          muted: '#8A8A8A',
        },
      },
      fontFamily: {
        sans: ['"Segoe UI"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"Cascadia Code"', 'Consolas', 'monospace'],
      },
      boxShadow: {
        studio: '0 0 18px rgba(245, 158, 11, 0.25)',
        studioStrong: '0 0 28px rgba(245, 158, 11, 0.45)',
      },
    },
  },
  plugins: [],
};
