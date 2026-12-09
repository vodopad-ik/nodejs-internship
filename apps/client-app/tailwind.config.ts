import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#0095f6',
          hover: '#1877f2',
          subtle: '#e8f4fd',
        },
        surface: {
          DEFAULT: '#ffffff',
          muted: '#fafafa',
          elevated: '#f4f4f5',
        },
        ink: {
          DEFAULT: '#18181b',
          muted: '#71717a',
          subtle: '#a1a1aa',
        },
        border: {
          DEFAULT: '#e4e4e7',
          strong: '#d4d4d8',
        },
        danger: {
          DEFAULT: '#ed4956',
          hover: '#c92a37',
          subtle: '#fef2f2',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
