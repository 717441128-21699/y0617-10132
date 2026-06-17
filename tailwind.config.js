/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
      padding: '1rem',
    },
    extend: {
      colors: {
        primary: {
          50: '#f0f4fa',
          100: '#d9e3f0',
          200: '#b3c7e1',
          300: '#8dabd2',
          400: '#668fc3',
          500: '#4073b4',
          600: '#335c90',
          700: '#1e3a5f',
          800: '#192f4d',
          900: '#13243a',
          950: '#0c1724',
        },
        accent: {
          50: '#fbf8f0',
          100: '#f5edd9',
          200: '#ebd9b2',
          300: '#e0c68c',
          400: '#d6b266',
          500: '#c9a961',
          600: '#b08c47',
          700: '#8a6b36',
          800: '#644a24',
          900: '#3e2a13',
        },
        success: {
          50: '#eafaf1',
          100: '#c8f0d8',
          200: '#97e1b5',
          300: '#65d292',
          400: '#34c36f',
          500: '#27ae60',
          600: '#1f8b4d',
          700: '#176839',
          800: '#0f4526',
          900: '#082313',
        },
        danger: {
          50: '#fbeaea',
          100: '#f5c8c8',
          200: '#eb9191',
          300: '#e05a5a',
          400: '#d63636',
          500: '#c0392b',
          600: '#9a2e22',
          700: '#73221a',
          800: '#4d1711',
          900: '#260b09',
        },
        neutral: {
          50: '#f8f9fb',
          100: '#eef0f4',
          200: '#dde1ea',
          300: '#ccd2df',
          400: '#aab3c5',
          500: '#8894aa',
          600: '#6c7688',
          700: '#535a66',
          800: '#3a3e47',
          900: '#2c3e50',
          950: '#1a252f',
        }
      },
      fontFamily: {
        serif: ['"Noto Serif SC"', 'Georgia', 'Cambria', 'Times New Roman', 'serif'],
        sans: ['"Noto Sans SC"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 2px 8px rgba(30, 58, 95, 0.06), 0 1px 3px rgba(30, 58, 95, 0.04)',
        'card-hover': '0 8px 24px rgba(30, 58, 95, 0.10), 0 2px 6px rgba(30, 58, 95, 0.06)',
        'nav': '0 1px 0 rgba(30, 58, 95, 0.08)',
        'deep': '0 20px 60px rgba(30, 58, 95, 0.15)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'fade-in-up': 'fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
        'scale-in': 'scaleIn 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      backgroundImage: {
        'gradient-primary': 'linear-gradient(135deg, #1e3a5f 0%, #335c90 100%)',
        'gradient-accent': 'linear-gradient(135deg, #c9a961 0%, #d6b266 100%)',
        'gradient-card': 'linear-gradient(180deg, #ffffff 0%, #f8f9fb 100%)',
        'grid-pattern': "linear-gradient(rgba(30, 58, 95, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(30, 58, 95, 0.03) 1px, transparent 1px)",
      },
      backgroundSize: {
        'grid': '24px 24px',
      },
      borderRadius: {
        'lg': '10px',
        'xl': '14px',
        '2xl': '20px',
      },
    },
  },
  plugins: [],
};
