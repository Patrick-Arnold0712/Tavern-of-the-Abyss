/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        comic: ['"Bangers"', '"ZCOOL QingKe HuangYou"', '"Microsoft YaHei"', 'sans-serif'],
        body: ['"Noto Sans SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif'],
      },
      colors: {
        abyss: {
          950: '#07040e',
          900: '#100820',
          800: '#1c0f36',
          700: '#2d1654',
        },
        neon: {
          purple: '#b829ff',
          gold: '#ffb703',
          orange: '#ff6b00',
          cyan: '#00f0ff',
          ice: '#38bdf8',
          crimson: '#ff1e56',
        },
      },
      boxShadow: {
        comic: '4px 4px 0px #000000',
        'comic-lg': '6px 6px 0px #000000',
        'comic-sm': '2px 2px 0px #000000',
        'neon-purple': '0 0 20px rgba(184, 41, 255, 0.6), 4px 4px 0px #000000',
        'neon-gold': '0 0 22px rgba(255, 183, 3, 0.7), 4px 4px 0px #000000',
        'neon-cyan': '0 0 20px rgba(0, 240, 255, 0.65), 4px 4px 0px #000000',
      },
    },
  },
  plugins: [],
};
