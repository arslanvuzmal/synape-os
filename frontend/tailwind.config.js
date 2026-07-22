/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        base: '#000000',      // True Black
        panel: '#0A0A0A',     // Deep Slate
        border: '#171717',    // Dark Charcoal
        textPrimary: '#F5F5F5',// Crisp White
        textMuted: '#A3A3A3', // Muted Grey
        accent: '#3B82F6',    // Utilitarian Blue for active states
        critical: '#EF4444',  // Strict Red for failures
        success: '#10B981',   // Strict Green for completion
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Geist Mono', 'monospace'],
      },
      spacing: {
        'tight': '0.375rem',  // For px-1.5 py-1.5
      }
    },
  },
  plugins: [],
}
