import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        noite: '#08110d', campo: '#101c16', relva: '#18291f', linha: '#26402f',
        verde: { DEFAULT: '#2ecc71', escuro: '#15803d' },
        ouro: '#f5c542', prata: '#cbd5e1', bronze: '#d08a4e',
        nevoa: '#a3b8ab',
      },
      fontFamily: { sans: ['var(--font-corpo)', 'sans-serif'], placar: ['var(--font-placar)', 'sans-serif'] },
    },
  },
} satisfies Config;
