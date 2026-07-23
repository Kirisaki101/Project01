/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'surface-default': '#F4F0EB',
        'surface-dark': '#EFE7DC',
        'surface-white': '#FFFFFF',
        'brand-primary': '#FF820C',
        'brand-primary-light': 'rgba(255, 130, 12, 0.2)',
        'primary': '#212121',
        'secondary': '#757575',
        'invert': '#FFFFFF',
      },
      fontFamily: {
        'sf': ['"SF Pro"', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        'h1': ['32px', '40px'],
        'h2': ['20px', '30px'],
      },
      fontWeight: {
        '650': 650,
        '590': 590,
      },
    },
  },
  plugins: [],
}
