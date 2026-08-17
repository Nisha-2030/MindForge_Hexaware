/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
          800: '#3730A3',
          900: '#312E81',
          navy: '#0F172A',
          navylight: '#1E293B',
          navymuted: '#334155'
        },
        trust: {
          trusted: '#10B981',
          trustedBg: '#ECFDF5',
          trustedBorder: '#A7F3D0',
          review: '#F59E0B',
          reviewBg: '#FFFBEB',
          reviewBorder: '#FDE68A',
          suspicious: '#EF4444',
          suspiciousBg: '#FEF2F2',
          suspiciousBorder: '#FECACA',
          invalid: '#991B1B',
          invalidBg: '#FEF2F2',
          invalidBorder: '#FCA5A5',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 2px 10px 0 rgba(0, 0, 0, 0.04), 0 1px 3px 0 rgba(0, 0, 0, 0.02)',
        'card': '0 4px 20px -2px rgba(0, 0, 0, 0.05), 0 2px 6px -1px rgba(0, 0, 0, 0.03)',
        'elevated': '0 10px 25px -5px rgba(0, 0, 0, 0.08), 0 8px 10px -6px rgba(0, 0, 0, 0.04)',
      }
    },
  },
  plugins: [],
}
