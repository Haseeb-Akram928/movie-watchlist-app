const API_URL = "https://www.omdbapi.com/";

export const MISSING_KEY_MESSAGE =
  "OMDb API key is missing. Set VITE_OMDB_API_KEY in a .env file and restart the app.";

export function hasApiKey() {
  return Boolean(import.meta.env.VITE_OMDB_API_KEY);
}

export async function fetchFromOmdb(params, signal) {
  const searchParams = new URLSearchParams({
    apikey: import.meta.env.VITE_OMDB_API_KEY,
    ...params,
  });

  let res;
  try {
    res = await fetch(`${API_URL}?${searchParams}`, { signal });
  } catch {
    throw new Error(
      "Could not reach the movie database. Check your connection and try again."
    );
  }

  // OMDb explains failures in the body, also for 401 (bad key, daily limit)
  const data = await res.json().catch(() => null);
  if (data?.Response === "False" && data.Error) throw new Error(data.Error);
  if (!res.ok || !data)
    throw new Error("Something went wrong with fetching movies");

  return data;
}
