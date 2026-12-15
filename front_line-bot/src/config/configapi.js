// Where the panel finds the API and the uploaded images (always ending in "/").
// Production build: the same domain as the site ("/"): nginx serves the site and passes /api and
// /app/images to the backend. Dev server (npm start): the backend on this machine.
// REACT_APP_API_URL (in .env.production / .env.development.local) overrides both, e.g. when the
// API runs on another domain. It is read at build time: change it, then build again.
const fallback = process.env.NODE_ENV === "production" ? "/" : "http://localhost:8081/";
const apiUrl = process.env.REACT_APP_API_URL || fallback;

const config = {
    API_SERVER: apiUrl.endsWith("/") ? apiUrl : `${apiUrl}/`,
};
export default config;
