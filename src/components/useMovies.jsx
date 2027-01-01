import { useState, useEffect } from "react";
import { fetchFromOmdb, hasApiKey, MISSING_KEY_MESSAGE } from "../omdb";

const SEARCH_DELAY = 300;

export default function useMovies(query) {
  const [movies, setMovies] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const searchText = query.trim();

  useEffect(
    function () {
      const controller = new AbortController();

      async function fetchMovies() {
        try {
          const data = await fetchFromOmdb(
            { s: searchText },
            controller.signal
          );
          if (controller.signal.aborted) return;

          setMovies(data.Search);
        } catch (err) {
          if (controller.signal.aborted) return;

          setMovies([]);
          setError(err.message);
        }
        setIsLoading(false);
      }

      if (!hasApiKey()) {
        setError(MISSING_KEY_MESSAGE);
        return;
      }

      setError("");

      if (searchText.length < 3) {
        setMovies([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      // Wait for a pause in typing, the free OMDb key has a daily request limit
      const timer = setTimeout(fetchMovies, SEARCH_DELAY);

      return function () {
        clearTimeout(timer);
        controller.abort();
      };
    },
    [searchText]
  );

  return { movies, isLoading, error };
}
