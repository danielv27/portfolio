# Daniel Verner — Portfolio

Personal portfolio website showcasing my experience, open source contributions, and expertise as a full-stack software engineer.

**Live:** [danielv27.github.io/Portfolio](https://danielv27.github.io/Portfolio)

## Tech Stack

- **Vue 3** with Composition API and TypeScript
- **Three.js** for the 3D console, loaded separately from the page
- **Vite** for development and builds
- **TailwindCSS** for styling
- Deployed via **GitHub Pages**

## Getting Started

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Deploy to GitHub Pages
npm run deploy
```

## Project Structure

```
src/
├── components/   # Page sections and navigation
├── scene/        # The 3D console, its scroll steps and the function field
├── data/         # Rayman 3 port progress (generated)
└── assets/
```

## Updating the Rayman 3 progress

```bash
python3 scripts/rayman-functions.py ../rayman3-vita/docs/PROGRESS.md
```

## License

This project is open source and available for reference.
