import { useEffect, useState, useRef } from "react";
import useMovies from "./components/useMovies";
import StarRating from "./components/StarRating";
import { fetchFromOmdb } from "./omdb";
import "./App.css";

const average = (arr) =>
  arr.reduce((acc, cur, i, arr) => acc + cur / arr.length, 0);

// OMDb sends "N/A" for values it does not know, they are saved as null
const toNumber = (value) =>
  Number.isFinite(Number(value)) ? Number(value) : null;

// Movies with an unknown value do not count towards the average
function formatAverage(values, unit = "") {
  const knownValues = values.filter((value) => Number.isFinite(value));
  if (values.length > 0 && knownValues.length === 0) return "N/A";
  return average(knownValues).toFixed(2) + unit;
}

const formatRuntime = (runtime) =>
  Number.isFinite(runtime) ? `${runtime} min` : "N/A";

function getStoredWatched() {
  try {
    const storedValue = JSON.parse(localStorage.getItem("watched"));
    if (!Array.isArray(storedValue)) return [];
    return storedValue.filter((movie) => movie?.imdbID);
  } catch {
    return [];
  }
}

export default function App() {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const { movies, isLoading, error } = useMovies(query);

  const [watched, setWatched] = useState(getStoredWatched);

  function handleSelectMovie(id) {
    setSelectedId((selectedId) => (id === selectedId ? null : id));
  }

  function handleCloseMovie() {
    setSelectedId(null);
  }

  function handleAddWatched(movie) {
    setWatched((watched) => [...watched, movie]);
  }

  function handleDeleteWatched(id) {
    setWatched((watched) => watched.filter((movie) => movie.imdbID !== id));
  }

  useEffect(
    function () {
      try {
        localStorage.setItem("watched", JSON.stringify(watched));
      } catch {
        // Storage is blocked or full: the list still works until the page closes
      }
    },
    [watched]
  );

  return (
    <>
      <NavBar>
        <Search query={query} setQuery={setQuery} />
        <NumResults movies={movies} />
      </NavBar>

      <Main>
        <Box label="search results">
          {isLoading && <Loader />}
          {!isLoading && !error && (
            <MovieList movies={movies} onSelectMovie={handleSelectMovie} />
          )}
          {error && <ErrorMessage message={error} />}
        </Box>

        <Box label="watched movies">
          {selectedId ? (
            <MovieDetails
              key={selectedId}
              selectedId={selectedId}
              onCloseMovie={handleCloseMovie}
              onAddWatched={handleAddWatched}
              watched={watched}
            />
          ) : (
            <>
              <WatchedSummary watched={watched} />
              <WatchedMoviesList
                watched={watched}
                onDeleteWatched={handleDeleteWatched}
              />
            </>
          )}
        </Box>
      </Main>
    </>
  );
}

function Loader() {
  return (
    <p className="loader" role="status">
      Loading...
    </p>
  );
}

function ErrorMessage({ message }) {
  return (
    <p className="error" role="alert">
      <span aria-hidden="true">⛔️</span> {message}
    </p>
  );
}

function NavBar({ children }) {
  return (
    <nav className="nav-bar">
      <Logo />
      {children}
    </nav>
  );
}

function Logo() {
  return (
    <div className="logo">
      <span aria-hidden="true">🍿</span>
      <h1>usePopcorn</h1>
    </div>
  );
}

function Search({ query, setQuery }) {
  const inputEl = useRef(null);

  useEffect(
    function () {
      function callback(e) {
        // Enter belongs to the focused control, if there is one
        if (document.activeElement?.closest("button, input")) return;

        if (e.code === "Enter") {
          inputEl.current.focus();
          setQuery("");
        }
      }

      document.addEventListener("keydown", callback);
      return () => document.removeEventListener("keydown", callback);
    },
    [setQuery]
  );

  return (
    <input
      className="search"
      type="text"
      aria-label="Search movies"
      placeholder="Search movies..."
      value={query}
      onChange={(e) => setQuery(e.target.value)}
      ref={inputEl}
    />
  );
}

function NumResults({ movies }) {
  return (
    <p className="num-results" role="status">
      Found <strong>{movies.length}</strong> results
    </p>
  );
}

function Main({ children }) {
  return <main className="main">{children}</main>;
}

function Box({ label, children }) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="box">
      <button
        type="button"
        className="btn-toggle"
        aria-label={`Toggle ${label}`}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        {isOpen ? "–" : "+"}
      </button>

      {isOpen && children}
    </div>
  );
}

function MovieList({ movies, onSelectMovie }) {
  return (
    <ul className="list list-movies">
      {movies?.map((movie) => (
        <Movie movie={movie} key={movie.imdbID} onSelectMovie={onSelectMovie} />
      ))}
    </ul>
  );
}

function Movie({ movie, onSelectMovie }) {
  return (
    <li>
      <Poster src={movie.Poster} title={movie.Title} />
      <h3>
        <button
          type="button"
          className="btn-movie"
          onClick={() => onSelectMovie(movie.imdbID)}
        >
          {movie.Title}
        </button>
      </h3>
      <div>
        <p>
          <span role="img" aria-label="Year">
            🗓
          </span>
          <span>{movie.Year}</span>
        </p>
      </div>
    </li>
  );
}

function Poster({ src, title }) {
  const [isBroken, setIsBroken] = useState(false);

  if (!src || src === "N/A" || isBroken)
    return (
      <span
        className="no-poster"
        role="img"
        aria-label={`No poster for ${title}`}
      >
        🎬
      </span>
    );

  return (
    <img src={src} alt={`${title} poster`} onError={() => setIsBroken(true)} />
  );
}

function MovieDetails({ selectedId, onCloseMovie, onAddWatched, watched }) {
  const [movie, setMovie] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [userRating, setUserRating] = useState("");
  const detailsEl = useRef(null);

  const isWatched = watched.map((movie) => movie.imdbID).includes(selectedId);
  const watchedUserRating = watched.find(
    (movie) => movie.imdbID === selectedId
  )?.userRating;

  const {
    Title: title,
    Year: year,
    Poster: poster,
    Runtime: runtime,
    imdbRating,
    Plot: plot,
    Released: released,
    Actors: actors,
    Director: director,
    Genre: genre,
  } = movie;

  function handleAdd() {
    const newWatchedMovie = {
      imdbID: selectedId,
      title,
      year,
      poster,
      imdbRating: toNumber(imdbRating),
      runtime: toNumber(runtime?.split(" ").at(0)),
      userRating,
    };

    onAddWatched(newWatchedMovie);
    onCloseMovie();
  }

  useEffect(
    function () {
      function callback(e) {
        if (e.code === "Escape") {
          onCloseMovie();
        }
      }

      document.addEventListener("keydown", callback);

      return function () {
        document.removeEventListener("keydown", callback);
      };
    },
    [onCloseMovie]
  );

  useEffect(
    function () {
      const controller = new AbortController();

      async function getMovieDetails() {
        try {
          setMovie(await fetchFromOmdb({ i: selectedId }, controller.signal));
        } catch (err) {
          if (controller.signal.aborted) return;

          setError(err.message);
        }
        setIsLoading(false);
      }
      getMovieDetails();

      return function () {
        controller.abort();
      };
    },
    [selectedId]
  );

  // Closing removes the focused button, so give the focus back to the movie
  useEffect(function () {
    const opener = document.activeElement;

    return function () {
      if (document.activeElement === document.body) opener.focus();
    };
  }, []);

  // On small screens the details are below the results, out of sight
  useEffect(
    function () {
      detailsEl.current.scrollIntoView();
    },
    [isLoading]
  );

  useEffect(
    function () {
      if (!title) return;
      document.title = `Movie | ${title}`;

      return function () {
        document.title = "usePopcorn";
      };
    },
    [title]
  );

  return (
    <div className="details" ref={detailsEl}>
      <button
        type="button"
        className="btn-back"
        aria-label="Close movie details"
        onClick={onCloseMovie}
      >
        &larr;
      </button>
      {isLoading && <Loader />}
      {error && <ErrorMessage message={error} />}
      {!isLoading && !error && (
        <>
          <header>
            <Poster src={poster} title={title} />
            <div className="details-overview">
              <h2>{title}</h2>
              <p>
                {released} &bull; {runtime}
              </p>
              <p>{genre}</p>
              <p>
                <span aria-hidden="true">⭐️</span>
                {imdbRating} IMDb rating
              </p>
            </div>
          </header>
          <section>
            <div className="rating">
              {!isWatched ? (
                <>
                  <StarRating
                    maxRating={10}
                    size={24}
                    onSetRating={setUserRating}
                  />
                  {userRating > 0 && (
                    <button
                      type="button"
                      className="btn-add"
                      onClick={handleAdd}
                    >
                      + Add to list
                    </button>
                  )}
                </>
              ) : (
                <p>
                  You rated this movie {watchedUserRating}{" "}
                  <span aria-hidden="true">⭐️</span>
                </p>
              )}
            </div>
            <p>
              <em>{plot}</em>
            </p>
            <p>Starring {actors}</p>
            <p>Directed by {director}</p>
          </section>
        </>
      )}
    </div>
  );
}

function WatchedSummary({ watched }) {
  const avgImdbRating = formatAverage(watched.map((movie) => movie.imdbRating));
  const avgUserRating = formatAverage(watched.map((movie) => movie.userRating));
  const avgRuntime = formatAverage(
    watched.map((movie) => movie.runtime),
    " min"
  );

  return (
    <div className="summary">
      <h2>Movies you watched</h2>
      <div>
        <p>
          <span aria-hidden="true">#️⃣</span>
          <span>
            {watched.length} {watched.length === 1 ? "movie" : "movies"}
          </span>
        </p>
        <p>
          <span role="img" aria-label="Average IMDb rating">
            ⭐️
          </span>
          <span>{avgImdbRating}</span>
        </p>
        <p>
          <span role="img" aria-label="Your average rating">
            🌟
          </span>
          <span>{avgUserRating}</span>
        </p>
        <p>
          <span role="img" aria-label="Average runtime">
            ⏳
          </span>
          <span>{avgRuntime}</span>
        </p>
      </div>
    </div>
  );
}

function WatchedMoviesList({ watched, onDeleteWatched }) {
  return (
    <ul className="list">
      {watched.map((movie) => (
        <WatchedMovie
          movie={movie}
          key={movie.imdbID}
          onDeleteWatched={onDeleteWatched}
        />
      ))}
    </ul>
  );
}

function WatchedMovie({ movie, onDeleteWatched }) {
  return (
    <li>
      <Poster src={movie.poster} title={movie.title} />
      <h3>{movie.title}</h3>
      <div>
        <p>
          <span role="img" aria-label="IMDb rating">
            ⭐️
          </span>
          <span>{movie.imdbRating ?? "N/A"}</span>
        </p>
        <p>
          <span role="img" aria-label="Your rating">
            🌟
          </span>
          <span>{movie.userRating}</span>
        </p>
        <p>
          <span role="img" aria-label="Runtime">
            ⏳
          </span>
          <span>{formatRuntime(movie.runtime)}</span>
        </p>

        <button
          type="button"
          className="btn-delete"
          aria-label={`Remove ${movie.title}`}
          onClick={() => onDeleteWatched(movie.imdbID)}
        >
          X
        </button>
      </div>
    </li>
  );
}
