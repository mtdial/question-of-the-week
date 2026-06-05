/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        garnet: {
          DEFAULT: '#73000A',
          dark: '#5A0008',
          light: '#8B1020',
        },
      },
    },
  },
  plugins: [],
}
