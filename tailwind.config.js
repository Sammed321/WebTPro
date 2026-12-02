/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'Manrope', 'Inter', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        canvas: 'rgb(var(--bg-canvas) / <alpha-value>)',
        surface: 'rgb(var(--bg-surface) / <alpha-value>)',
        elevated: 'rgb(var(--bg-elevated) / <alpha-value>)',
        borderc: 'rgb(var(--border-subtle) / <alpha-value>)',
        primary: 'rgb(var(--text-primary) / <alpha-value>)',
        secondary: 'rgb(var(--text-secondary) / <alpha-value>)',
        muted: 'rgb(var(--text-muted) / <alpha-value>)',
        brand: {
          yellow: '#F9D83D',
          bright: '#FFD928',
          soft: '#FFF3A6',
          cream: '#FFFBEA',
        },
        accent: {
          purple: '#7766D8',
          teal: '#39B8A5',
          violet: '#7766D8',
          indigo: '#7766D8',
          cyan: '#39B8A5',
        },
      },
      boxShadow: {
        glow: '0 10px 28px -8px rgba(249, 216, 61, 0.55)',
        'glow-cyan': '0 10px 25px -8px rgba(57, 184, 165, 0.3)',
        card: '0 8px 30px rgba(23, 23, 23, 0.06)',
        panel: '0 24px 64px -18px rgba(23, 23, 23, 0.12)',
      },
    },
  },
  plugins: [],
};
