/**
 * Design tokens. Nilai warnanya ada di src/index.css (CSS variables),
 * sehingga light/dark mode cukup menukar variabel tanpa `dark:` di komponen.
 * Dimuat lewat `@config` di index.css (Tailwind v4).
 */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        muted: 'var(--muted)',
        ink: 'var(--ink)',
        subtle: 'var(--subtle)',
        line: 'var(--line)',
        accent: 'var(--accent)',
        'accent-hover': 'var(--accent-hover)',
        'on-accent': 'var(--on-accent)',
        danger: 'var(--danger)',
        success: 'var(--success)',
        overlay: 'var(--overlay)',
      },
      fontFamily: { sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'] },
      borderRadius: { card: '12px', btn: '8px' },
      boxShadow: { soft: '0 1px 3px rgb(0 0 0 / 0.05)' },
    },
  },
};
