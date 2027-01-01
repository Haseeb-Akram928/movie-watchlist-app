import { useState, useEffect } from "react";
import { fetchFromOmdb, hasApiKey, MISSING_KEY_MESSAGE } from "../omdb";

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
      fetchMovies();

      return function () {
        controller.abort();
      };
    },
    [searchText]
  );

  return { movies, isLoading, error };
}
