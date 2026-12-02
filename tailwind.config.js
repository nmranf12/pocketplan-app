/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F8E9DC',
        sage: { DEFAULT: '#91A98B', soft: '#C9D6C5' },
        peach: { DEFAULT: '#F3B7A6', soft: '#F9DDD3' },
        butter: { DEFAULT: '#F5D982', soft: '#FAEBB9' },
        paper: '#FFFCF7',
        ink: { DEFAULT: '#302A28', soft: '#6B605B' },
        rose: '#E39A8D',
      },
      fontFamily: { sans: ['Nunito', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'] },
      borderRadius: { card: '26px' },
      boxShadow: {
        pop: '3px 4px 0 #302A28',
        'pop-sm': '2px 3px 0 #302A28',
        'pop-lg': '4px 6px 0 #302A28',
      },
    },
  },
  plugins: [],
}
