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
          teal: '#127A82',
          'teal-hover': '#0E6269',
          'teal-subtle': '#E7F4F5',
          gold: '#9E7328',
          'gold-subtle': '#F6F0E4',
        },
        surface: {
          canvas: '#F7F7F9',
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
