/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Segoe UI', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 20px -2px rgba(15, 44, 89, 0.06), 0 1px 3px 0 rgba(15, 44, 89, 0.04)',
        elevated: '0 12px 32px -4px rgba(15, 44, 89, 0.12), 0 4px 10px -2px rgba(15, 44, 89, 0.05)',
      },
    },
  },
  plugins: [],
};
