/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        mospi: {
          50: '#f0f6fc',
          100: '#e1eef9',
          200: '#b8dbf2',
          500: '#0f3a68', // Official Navy
          600: '#0c2e53',
          700: '#09233f',
          800: '#06172a',
          900: '#030c15',
          gold: '#d97706',
          saffron: '#ea580c',
          green: '#059669',
        }
      }
    },
  },
  plugins: [],
}
