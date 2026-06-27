/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        tactical: {
          dark: '#050a08',
          card: 'rgba(10, 20, 16, 0.7)',
          green: '#00ff66',
          bright: '#10b981',
          blue: '#00ccff',
          red: '#ef4444',
          yellow: '#f59e0b',
          muted: '#8e9d96',
          border: 'rgba(16, 185, 129, 0.2)',
          'border-hover': 'rgba(16, 185, 129, 0.5)',
        }
      },
      fontFamily: {
        mono: ['Share Tech Mono', 'monospace'],
      },
      backgroundImage: {
        'grid-pattern': 'radial-gradient(circle, rgba(16, 185, 129, 0.15) 1px, transparent 1px)',
      },
      animation: {
        'scanline': 'scan 8s linear infinite',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'radar-sweep': 'sweep 4s linear infinite',
      },
      keyframes: {
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        sweep: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        }
      }
    },
  },
  plugins: [],
}
