/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,ts}"],
  theme: {
    extend: {
      // Marca DIO (logo): violeta e índigo unificados, cian de acento y fondos oscuros «ink».
      colors: {
        indigo: {
          50: '#f5f1ff', 100: '#ece4ff', 200: '#dacbff', 300: '#bfa4fd', 400: '#9f74f8',
          500: '#844bf0', 600: '#6a35d9', 700: '#5a29bb', 800: '#4a2399', 900: '#3e1f7c', 950: '#250f53',
        },
        brand: {
          50: '#f5f1ff', 100: '#ece4ff', 200: '#dacbff', 300: '#bfa4fd', 400: '#9f74f8',
          500: '#844bf0', 600: '#6a35d9', 700: '#5a29bb', 800: '#4a2399', 900: '#3e1f7c', 950: '#250f53',
        },
        accent: {
          50: '#ecfeff', 100: '#cefafe', 200: '#a1f2fb', 300: '#62e5f5', 400: '#1fcfe5',
          500: '#03bfd4', 600: '#0397b0', 700: '#0a788e', 800: '#116174', 900: '#145162', 950: '#063544',
        },
        ink: { 950: '#0a0718', 900: '#110c26', 800: '#1a1336', 700: '#261c4a' },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans Variable"', '"Plus Jakarta Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
