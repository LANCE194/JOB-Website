/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0a0d0b',        // primary background
        panel: '#10140f',      // card / panel surface
        panel2: '#151a13',     // slightly raised surface
        line: '#212821',       // hairline borders
        accent: '#3dff8a',     // signal green
        accentDim: '#1f5c37',  // muted green for depth
        cream: '#f4f7f3',      // primary text
        muted: '#8b968c',      // secondary text
      },
      fontFamily: {
        sans: ['Poppins', 'sans-serif'],
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '50%': { transform: 'translateY(-14px) rotate(2deg)' },
        },
        riseIn: {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        // modal / popover entrance
        popIn: {
          '0%': { opacity: '0', transform: 'translateY(8px) scale(0.96)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        // typing cursor in the hero
        blink: {
          '0%, 49%': { opacity: '1' },
          '50%, 100%': { opacity: '0' },
        },
        // slow sweep for gradient text (needs bg-[length:200%_auto])
        gradientShift: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        // soft expanding ring (active nav icon, "coming soon" badge)
        pulseRing: {
          '0%': { boxShadow: '0 0 0 0 rgba(61, 255, 138, 0.35)' },
          '70%': { boxShadow: '0 0 0 10px rgba(61, 255, 138, 0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(61, 255, 138, 0)' },
        },
      },
      animation: {
        marquee: 'marquee 28s linear infinite',
        floatSlow: 'floatSlow 6s ease-in-out infinite',
        riseIn: 'riseIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) both',
        popIn: 'popIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) both',
        blink: 'blink 1s step-end infinite',
        gradientShift: 'gradientShift 6s ease-in-out infinite',
        pulseRing: 'pulseRing 2.2s ease-out infinite',
      },
    },
  },
  plugins: [],
}
