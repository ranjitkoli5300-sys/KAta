/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070B16',
          900: '#0A0F1E',
          800: '#0F172A',
          700: '#162038',
        },
        kata: {
          blue: '#3B82F6',
          purple: '#7C3AED',
          indigo: '#4F46E5',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        'kata-glow': '0 12px 40px -12px rgba(99, 102, 241, 0.35)',
        'kata-card': '0 10px 30px -10px rgba(2, 6, 23, 0.5)',
      },
    },
  },
  plugins: [],
};
