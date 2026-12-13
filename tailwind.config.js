/** Design tokens come from the original ProBrush quotation HTML (CSS variables in styles/index.css). */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--bg) / <alpha-value>)',
        card: 'rgb(var(--card) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        mut: 'rgb(var(--mut) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        soft: 'rgb(var(--soft) / <alpha-value>)',
        brand: 'rgb(var(--g) / <alpha-value>)',
        'brand-dark': 'rgb(var(--gd) / <alpha-value>)',
        'brand-ink': 'rgb(var(--g-ink) / <alpha-value>)',
        danger: 'rgb(var(--danger) / <alpha-value>)',
      },
      fontFamily: { sans: ['Cairo', 'Segoe UI', 'Tahoma', 'sans-serif'] },
      borderRadius: { xl: '12px' },
    },
  },
  plugins: [],
}
