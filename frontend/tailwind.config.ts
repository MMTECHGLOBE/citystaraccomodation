import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/context/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#091E32',
          'navy-hover': '#0E2D4A',
          gold: '#A67C37',
          'gold-hover': '#8C662B',
          'gold-subtle': '#F7F1E5',
        },
        surface: {
          canvas: '#F8F9FA',
          card: '#FFFFFF',
          border: '#E2E6EC',
        },
        ink: {
          primary: '#091E32',
          muted: '#4A5568',
          inverse: '#FFFFFF',
        },
      },
      fontFamily: {
        serif: ['var(--font-playfair)', 'Georgia', 'serif'],
        sans: ['var(--font-outfit)', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
