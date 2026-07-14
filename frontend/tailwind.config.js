/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        govblue: {
          50: '#f0f4f9',
          100: '#e1e8f2',
          200: '#c2d1e6',
          300: '#94b0d4',
          400: '#608abf',
          500: '#3e6da8',
          600: '#2f558b',
          700: '#274572',
          800: '#223c61',
          900: '#203452',
          950: '#152238',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
