/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,vue}",
    ],
    theme: {
        screens: {
            md: '768px',
            lg: '1024px',
            // The 3D stage switches from stacked to side by side on shape, not width.
            wide: {raw: '(min-aspect-ratio: 21/20)'},
        },
        colors: {
            transparent: 'transparent',
            current: 'currentColor',
            white: '#ffffff',
            ink: '#0c1a33',
            cobalt: {DEFAULT: '#1746c7', bright: '#2f6bf2', pale: '#cddcff'},
            paper: '#f7f5ef',
            blue: {DEFAULT: '#0f7be0', pale: '#bfe3ff'},
            coral: '#ff7d70',
            mist: '#d6dfeb',
        },
        fontFamily: {
            display: ['"Unbounded Variable"', 'sans-serif'],
            body: ['"Onest Variable"', 'sans-serif'],
            code: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
        },
    },
    plugins: [],
}
