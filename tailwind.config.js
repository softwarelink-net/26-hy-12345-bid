/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        gov: {
          50: '#eff4ff',
          100: '#dbe6fe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#1e40af',
          600: '#1e3a8a',
          700: '#1e3a8a',
          800: '#172554',
          900: '#0f1c3f',
          950: '#0b1226',
        },
        seal: {
          DEFAULT: '#b91c1c',
          gold: '#c9a227',
        },
      },
      fontFamily: {
        sans: ['"Source Han Sans SC"', '"PingFang SC"', '"Microsoft YaHei"', '"Segoe UI"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        banner: '0 2px 10px rgba(0, 0, 0, 0.2)',
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
}
