/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#101113',
          secondary: '#181A1D',
          tertiary: '#22252A',
        },
        text: {
          primary: '#F3F0E9',
          secondary: '#92969E',
          tertiary: '#6B6E76',
        },
        accent: {
          primary: '#C69A62',
          hover: '#D4A875',
          active: '#B88B53',
        },
        success: '#6DBB91',
        error: '#D66F70',
        warning: '#D9AD65',
        info: '#7BA3D6',
        border: {
          primary: '#34373D',
          secondary: '#2A2D33',
          focus: '#C69A62',
        },
        chess: {
          light: '#E8E4D9',
          dark: '#3A3D43',
          selected: '#C69A62',
        },
        board: {
          light: '#E8E4D9',
          dark: '#8B6F47',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        xs: ['0.75rem', { lineHeight: '1.5' }],
        sm: ['0.875rem', { lineHeight: '1.5' }],
        base: ['1rem', { lineHeight: '1.5' }],
        lg: ['1.125rem', { lineHeight: '1.75' }],
        xl: ['1.25rem', { lineHeight: '1.5' }],
        '2xl': ['1.5rem', { lineHeight: '1.25' }],
        '3xl': ['1.875rem', { lineHeight: '1.25' }],
        '4xl': ['2.25rem', { lineHeight: '1.25' }],
        '5xl': ['3rem', { lineHeight: '1.25' }],
      },
      spacing: {
        18: '4.5rem',
        22: '5.5rem',
      },
      borderRadius: {
        'sm': '0.25rem',
        'md': '0.375rem',
        'lg': '0.5rem',
        'xl': '0.75rem',
        '2xl': '1rem',
      },
      boxShadow: {
        sm: '0 1px 2px 0 rgba(0, 0, 0, 0.3)',
        md: '0 4px 6px -1px rgba(0, 0, 0, 0.4), 0 2px 4px -1px rgba(0, 0, 0, 0.3)',
        lg: '0 10px 15px -3px rgba(0, 0, 0, 0.5), 0 4px 6px -2px rgba(0, 0, 0, 0.3)',
        xl: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.3)',
      },
      transitionDuration: {
        fast: '150ms',
        base: '200ms',
        slow: '300ms',
      },
      zIndex: {
        dropdown: '50',
        'modal-backdrop': '100',
        modal: '110',
        toast: '200',
        tooltip: '300',
      },
    },
  },
  plugins: [],
};
