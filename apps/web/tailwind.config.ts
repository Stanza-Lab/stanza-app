import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        stellar: {
          dark: '#05070D',
          deeper: '#020308',
          card: '#0A0F1C',
          border: '#1B2438',
          hover: '#121A2D',
          cyan: '#7CE8FF',
          emerald: '#8CF5C4',
          violet: '#9D8CFF',
          accent: '#7CE8FF',
          amber: '#FFC46B',
          rose: '#FF7A8A',
          ink: '#F4F1E8',
          muted: '#8D97AC',
        },
      },
      fontFamily: {
        sans: [
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
        mono: [
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'brand-glow':
          'radial-gradient(circle at 50% 0%, rgba(124, 232, 255, 0.12) 0%, transparent 65%)',
      },
      letterSpacing: {
        tightest: '-0.04em',
      },
    },
  },
  plugins: [],
};

export default config;
