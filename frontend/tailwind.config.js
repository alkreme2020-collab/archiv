/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fdf2f2',
          100: '#fbe5e6',
          200: '#f7cfd0',
          300: '#efa7ab',
          400: '#e1757b',
          500: '#cf4950',
          600: '#a3262c',
          700: '#801c20',
          800: '#6b1b20',
          900: '#53181b',
        },
        accent: {
          50: '#fdfaf2',
          100: '#faebd4',
          200: '#f3d3a7',
          300: '#ebba7a',
          400: '#e19b4c',
          500: '#d97d24',
          600: '#b55a15',
          700: '#8c3e0e',
          800: '#6c2e0c',
          900: '#4f200b',
        }
      },
      fontFamily: {
        sans: ['Cairo', 'Tajawal', 'sans-serif'],
        serif: ['Amiri', 'serif'],
      }
    },
  },
  plugins: [],
}
