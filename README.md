# Frank Lenoci's Portfolio

A React portfolio website showcasing projects, certifications, contact links, and interactive Three.js scenes.

## Development

```sh
npm install
npm start
```

The development server runs at `http://localhost:3000`.

## Available scripts

- `npm start` starts the development server.
- `npm test -- --watchAll=false` runs the test suite once.
- `npm run build` creates an optimized production build in `build/`.
- `npm run deploy` builds and deploys the site to GitHub Pages.

## Spotify integration

The recently played track section expects these environment variables:

- `REACT_APP_CLIENT_ID`
- `REACT_APP_CLIENT_SECRET`
- `REACT_APP_REFESH_TOKEN`

Keep credentials in a local `.env` file, which is ignored by Git.
