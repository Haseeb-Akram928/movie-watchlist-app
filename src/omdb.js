const API_URL = "https://www.omdbapi.com/";

export const MISSING_KEY_MESSAGE =
  "OMDb API key is missing. Set VITE_OMDB_API_KEY in a .env file and restart the app.";

export function hasApiKey() {
  return Boolean(import.meta.env.VITE_OMDB_API_KEY);
}

export function getOmdbUrl(params) {
  const searchParams = new URLSearchParams({
    apikey: import.meta.env.VITE_OMDB_API_KEY,
    ...params,
  });

  return `${API_URL}?${searchParams}`;
}
