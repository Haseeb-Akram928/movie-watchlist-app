import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

const searchResult = {
  Response: "True",
  Search: [
    {
      imdbID: "tt1375666",
      Title: "Inception",
      Year: "2010",
      Poster: "https://example.com/inception.jpg",
    },
    { imdbID: "tt7321322", Title: "The Crack", Year: "2019", Poster: "N/A" },
  ],
};

const inception = {
  Response: "True",
  Title: "Inception",
  Year: "2010",
  Poster: "https://example.com/inception.jpg",
  Runtime: "148 min",
  imdbRating: "8.8",
  Plot: "A thief steals secrets through dreams.",
  Released: "16 Jul 2010",
  Actors: "Leonardo DiCaprio",
  Director: "Christopher Nolan",
  Genre: "Action, Sci-Fi",
};

const theCrack = { ...inception, Title: "The Crack", Poster: "N/A" };

// Answers OMDb requests by their "s" or "i" value, the real API is never called.
// A function is called for its answer, anything else is sent as JSON.
function mockOmdb(answers) {
  const fetchMock = vi.fn((url, { signal } = {}) => {
    const params = new URL(url).searchParams;
    const answer = answers[params.get("s") ?? params.get("i")];

    return new Promise((resolve, reject) => {
      signal?.addEventListener("abort", () => reject(signal.reason));
      Promise.resolve(
        typeof answer === "function" ? answer() : Response.json(answer)
      ).then(resolve, reject);
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const neverAnswers = () => new Promise(() => {});

async function searchFor(title) {
  await userEvent.click(screen.getByLabelText("Search movies"));
  await userEvent.paste(title);
  await screen.findByText(searchResult.Search[0].Title);
}

function selectMovie(title) {
  return userEvent.click(screen.getByRole("button", { name: title }));
}

function rateSelectedMovie(rating) {
  return userEvent.click(
    screen.getByRole("button", { name: `Rate ${rating} out of 10` })
  );
}

beforeEach(() => {
  vi.stubEnv("VITE_OMDB_API_KEY", "test-key");
});

const savedMovie = {
  imdbID: "tt0169102",
  title: "Lagaan: Once Upon a Time in India",
  year: "2001",
  poster: "https://example.com/lagaan.jpg",
  imdbRating: 8.1,
  runtime: 224,
  userRating: 7,
};

describe("saved watched list", () => {
  it("starts with an empty list for a first-time visitor", () => {
    render(<App />);

    expect(screen.getByText("0 movies")).toBeInTheDocument();
  });

  it("shows the movies saved by an earlier visit", () => {
    localStorage.setItem("watched", JSON.stringify([savedMovie]));
    render(<App />);

    expect(screen.getByText(savedMovie.title)).toBeInTheDocument();
    expect(screen.getByText("224 min")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("watched"))).toEqual([savedMovie]);
  });

  it("removes a movie", async () => {
    localStorage.setItem("watched", JSON.stringify([savedMovie]));
    render(<App />);

    await userEvent.click(
      screen.getByRole("button", { name: `Remove ${savedMovie.title}` })
    );

    expect(screen.getByText("0 movies")).toBeInTheDocument();
    expect(localStorage.getItem("watched")).toBe("[]");
  });

  it.each(["{not json", "null", '{"title":"x"}', "[null]"])(
    "ignores unusable saved data: %s",
    (storedValue) => {
      localStorage.setItem("watched", storedValue);
      render(<App />);

      expect(screen.getByText("0 movies")).toBeInTheDocument();
    }
  );

  it("leaves unknown values out of the averages", () => {
    // Older versions saved an unknown rating or runtime as null
    const unknown = { imdbRating: null, runtime: null, poster: "N/A" };
    const movies = [
      savedMovie,
      { ...savedMovie, ...unknown, imdbID: "tt0000001", title: "Rare Film" },
    ];
    localStorage.setItem("watched", JSON.stringify(movies));
    const { container } = render(<App />);

    expect(container.querySelector(".summary")).toHaveTextContent(
      /2 movies.*8\.10.*7\.00.*224\.00 min/
    );
    expect(screen.getByText("Rare Film").closest("li")).toHaveTextContent(
      /N\/A.*7.*N\/A/
    );
    expect(
      screen.getByRole("img", { name: "No poster for Rare Film" })
    ).toBeInTheDocument();
  });

  it("replaces a poster that fails to load", () => {
    localStorage.setItem("watched", JSON.stringify([savedMovie]));
    render(<App />);

    fireEvent.error(screen.getByAltText(`${savedMovie.title} poster`));

    expect(
      screen.getByRole("img", { name: `No poster for ${savedMovie.title}` })
    ).toBeInTheDocument();
  });

  it("still works when storage is blocked", () => {
    const blocked = () => {
      throw new DOMException("Access denied", "SecurityError");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });
    render(<App />);

    expect(screen.getByText("0 movies")).toBeInTheDocument();
  });
});

describe("OMDb configuration", () => {
  it("explains on screen that the API key is missing", async () => {
    vi.stubEnv("VITE_OMDB_API_KEY", "");
    const fetchMock = mockOmdb({});
    render(<App />);

    await userEvent.type(screen.getByLabelText("Search movies"), "inception");

    expect(screen.getByText(/VITE_OMDB_API_KEY/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("searches over https with the configured key and an encoded title", async () => {
    const fetchMock = mockOmdb({ "fast & furious": searchResult });
    render(<App />);

    await userEvent.click(screen.getByLabelText("Search movies"));
    await userEvent.paste("fast & furious");

    expect(await screen.findByText("Inception")).toBeInTheDocument();
    const url = new URL(fetchMock.mock.lastCall[0]);
    expect(url.origin).toBe("https://www.omdbapi.com");
    expect(url.searchParams.get("apikey")).toBe("test-key");
    expect(url.searchParams.get("s")).toBe("fast & furious");
  });
});

describe("movie search", () => {
  it("sends one request for a title typed without a pause", async () => {
    const fetchMock = mockOmdb({ inception: searchResult });
    render(<App />);

    await userEvent.type(screen.getByLabelText("Search movies"), "inception ");

    expect(await screen.findByText("Inception")).toBeInTheDocument();
    expect(screen.getByText(/^Found/)).toHaveTextContent("Found 2 results");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps loading while a newer search replaces an aborted one", async () => {
    const fetchMock = mockOmdb({ inc: neverAnswers, ince: neverAnswers });
    render(<App />);

    await userEvent.type(screen.getByLabelText("Search movies"), "inc");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await userEvent.type(screen.getByLabelText("Search movies"), "e");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("ignores a late answer to an older search", async () => {
    let answerOlder;
    mockOmdb({
      inc: () =>
        new Promise((resolve) => {
          answerOlder = () =>
            resolve(
              Response.json({
                Response: "True",
                Search: [{ ...searchResult.Search[0], Title: "Older result" }],
              })
            );
        }),
      inception: searchResult,
    });
    render(<App />);
    const search = screen.getByLabelText("Search movies");

    await userEvent.type(search, "inc");
    await waitFor(() => expect(answerOlder).toBeDefined());
    await userEvent.type(search, "eption");
    await screen.findByText("Inception");
    await act(async () => answerOlder());

    expect(screen.getByText("Inception")).toBeInTheDocument();
    expect(screen.queryByText("Older result")).not.toBeInTheDocument();
  });

  it("shows a general message when the server answers with a web page", async () => {
    mockOmdb({
      inception: () => new Response("<h1>Server error</h1>", { status: 500 }),
    });
    render(<App />);

    await userEvent.type(screen.getByLabelText("Search movies"), "inception");

    expect(
      await screen.findByText(/Something went wrong with fetching movies/)
    ).toBeInTheDocument();
  });

  it("clears and focuses the search when Enter is pressed on the page", async () => {
    mockOmdb({ inception: searchResult });
    render(<App />);
    const search = screen.getByLabelText("Search movies");

    await searchFor("inception");
    act(() => search.blur());
    await userEvent.keyboard("{Enter}");

    expect(search).toHaveFocus();
    expect(search).toHaveValue("");
  });

  it("leaves Enter to the focused button", async () => {
    mockOmdb({ inception: searchResult });
    render(<App />);

    await searchFor("inception");
    act(() => screen.getByLabelText("Toggle watched movies").focus());
    await userEvent.keyboard("{Enter}");

    expect(screen.getByLabelText("Search movies")).toHaveValue("inception");
    expect(screen.queryByText("Movies you watched")).not.toBeInTheDocument();
  });

  it("stops loading when the search text becomes too short", async () => {
    mockOmdb({ inc: neverAnswers });
    render(<App />);

    await userEvent.type(
      screen.getByLabelText("Search movies"),
      "inc{Backspace}"
    );

    expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
  });

  it.each([
    ["Too many results.", 200],
    ["Invalid API key!", 401],
  ])("shows the reason OMDb gives: %s", async (reason, status) => {
    mockOmdb({
      the: () =>
        Response.json({ Response: "False", Error: reason }, { status }),
    });
    render(<App />);

    await userEvent.type(screen.getByLabelText("Search movies"), "the");

    expect(await screen.findByText(reason)).toBeInTheDocument();
  });

  it("clears the previous results when a search fails", async () => {
    mockOmdb({
      inception: searchResult,
      inceptionx: () => Promise.reject(new TypeError("Failed to fetch")),
    });
    render(<App />);

    await searchFor("inception");
    await userEvent.type(screen.getByLabelText("Search movies"), "x");

    expect(
      await screen.findByText(/Could not reach the movie database/)
    ).toBeInTheDocument();
    expect(screen.getByText("0")).toBeInTheDocument();
  });
});

describe("movie details", () => {
  it("adds a rated movie to the watched list", async () => {
    mockOmdb({ inception: searchResult, tt1375666: inception });
    render(<App />);

    await searchFor("inception");
    await selectMovie("Inception");
    await screen.findByText(inception.Plot);
    await rateSelectedMovie(9);
    await userEvent.click(screen.getByText("+ Add to list"));

    expect(screen.getByText("Movies you watched")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("watched"))).toEqual([
      {
        imdbID: "tt1375666",
        title: "Inception",
        year: "2010",
        poster: "https://example.com/inception.jpg",
        imdbRating: 8.8,
        runtime: 148,
        userRating: 9,
      },
    ]);
  });

  it("scrolls to the details of the selected movie", async () => {
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView");
    mockOmdb({ inception: searchResult, tt1375666: inception });
    render(<App />);

    await searchFor("inception");
    expect(scrollIntoView).not.toHaveBeenCalled();
    await selectMovie("Inception");
    await screen.findByText(inception.Plot);

    expect(scrollIntoView.mock.contexts.at(-1)).toHaveClass("details");
    scrollIntoView.mockRestore();
  });

  it("opens and closes with the keyboard", async () => {
    mockOmdb({ inception: searchResult, tt1375666: inception });
    render(<App />);

    await searchFor("inception");
    act(() => screen.getByRole("button", { name: "Inception" }).focus());
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByText(inception.Plot)).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");

    expect(screen.getByText("Movies you watched")).toBeInTheDocument();
  });

  it.each(["Close movie details", "+ Add to list"])(
    "returns the focus to the movie after %s",
    async (buttonName) => {
      mockOmdb({ inception: searchResult, tt1375666: inception });
      render(<App />);

      await searchFor("inception");
      await selectMovie("Inception");
      await screen.findByText(inception.Plot);
      await rateSelectedMovie(9);
      await userEvent.click(screen.getByRole("button", { name: buttonName }));

      expect(screen.getByRole("button", { name: "Inception" })).toHaveFocus();
    }
  );

  it("adds a movie whose rating and runtime are unknown", async () => {
    mockOmdb({
      inception: searchResult,
      tt1375666: { ...inception, imdbRating: "N/A", Runtime: "N/A" },
    });
    const { container } = render(<App />);

    await searchFor("inception");
    await selectMovie("Inception");
    await screen.findByText(inception.Plot);
    await rateSelectedMovie(9);
    await userEvent.click(screen.getByText("+ Add to list"));

    expect(container.querySelector(".summary")).toHaveTextContent(
      /1 movie[^s].*N\/A.*9\.00.*N\/A$/
    );
    expect(container).not.toHaveTextContent("NaN");
  });

  it("shows an error that can be closed when the details fail to load", async () => {
    mockOmdb({
      inception: searchResult,
      tt1375666: () => Promise.reject(new TypeError("Failed to fetch")),
    });
    render(<App />);

    await searchFor("inception");
    await selectMovie("Inception");

    expect(
      await screen.findByText(/Could not reach the movie database/)
    ).toBeInTheDocument();
    expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("Close movie details"));
    expect(screen.getByText("Movies you watched")).toBeInTheDocument();
  });

  it("ignores a late answer for a movie that is no longer selected", async () => {
    let answerInception;
    mockOmdb({
      inception: searchResult,
      tt1375666: () =>
        new Promise((resolve) => {
          answerInception = () => resolve(Response.json(inception));
        }),
      tt7321322: theCrack,
    });
    render(<App />);

    await searchFor("inception");
    await selectMovie("Inception");
    await selectMovie("The Crack");
    await screen.findByRole("heading", { level: 2, name: "The Crack" });
    await act(async () => answerInception());

    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "The Crack"
    );
    expect(document.title).toBe("Movie | The Crack");
  });

  it("does not carry a rating over to the next movie", async () => {
    mockOmdb({
      inception: searchResult,
      tt1375666: inception,
      tt7321322: theCrack,
    });
    render(<App />);

    await searchFor("inception");
    await selectMovie("Inception");
    await screen.findByRole("heading", { level: 2, name: "Inception" });
    await rateSelectedMovie(9);
    expect(screen.getByText("+ Add to list")).toBeInTheDocument();
    await selectMovie("The Crack");
    await screen.findByRole("heading", { level: 2, name: "The Crack" });

    expect(screen.queryByText("+ Add to list")).not.toBeInTheDocument();
  });
});
