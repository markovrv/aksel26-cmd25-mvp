/** @type {import('tailwindcss').Config} */
export default {
	content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
	theme: {
		extend: {
			colors: {
				bg: "#F8FAFC",
				surface: "#FFFFFF",
				primary: "#0F172A",
				accent: "#3B82F6",
				muted: "#94A3B8",
				border: "#E2E8F0",
				error: "#EF4444",
				"error-bg": "#FEF2F2",
				"hover-bg": "#F1F5F9",
				transport: "#F59E0B",
			},
			fontFamily: {
				sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
			},
		},
	},
	plugins: [],
};