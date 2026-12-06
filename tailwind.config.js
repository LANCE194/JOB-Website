/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Palette: midnight navy surfaces with a royal-blue → cyan accent.
      // Token names are kept from the original theme so every component picks the new
      // colours up automatically. Hard-coded glows use rgba(79,140,255,…) = accent.
      colors: {
        ink: '#070b14',        // page background
        panel: '#0d1322',      // card / panel surface
        panel2: '#121a2e',     // raised surface
        line: '#1e2940',       // hairline borders
        accent: '#4f8cff',     // primary: royal blue (6:1 on ink, ink text on it is 6:1 too)
        accent2: '#22d3ee',    // secondary: cyan, used in gradients
        violet: '#7c5cff',     // tertiary: only for soft glows
        accentDim: '#1b3a73',  // muted blue for depth
        cream: '#f1f5fb',      // primary text
        muted: '#93a0b8',      // secondary text (7:1 on ink)
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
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
          '0%': { opacity: '0', transform: 'translateY(18px)', filter: 'blur(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)', filter: 'blur(0)' },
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
          '0%': { boxShadow: '0 0 0 0 rgba(79, 140, 255, 0.35)' },
          '70%': { boxShadow: '0 0 0 10px rgba(79, 140, 255, 0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(79, 140, 255, 0)' },
        },
      },
      animation: {
        marquee: 'marquee 36s linear infinite',
        floatSlow: 'floatSlow 6s ease-in-out infinite',
        riseIn: 'riseIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) both',
        popIn: 'popIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) both',
        blink: 'blink 1s step-end infinite',
        gradientShift: 'gradientShift 6s ease-in-out infinite',
        pulseRing: 'pulseRing 2.2s ease-out infinite',
      },
    },
  },
  plugins: [],
}
