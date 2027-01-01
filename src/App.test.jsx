import { render, screen } from "@testing-library/react";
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

// Answers OMDb requests by their "s" or "i" value, the real API is never called
function mockOmdb(answers) {
  const fetchMock = vi.fn(async (url) => {
    const params = new URL(url).searchParams;
    const answer = answers[params.get("s") ?? params.get("i")];
    return Response.json(answer);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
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

  it.each(["{not json", "null", '{"title":"x"}', "[null]"])(
    "ignores unusable saved data: %s",
    (storedValue) => {
      localStorage.setItem("watched", storedValue);
      render(<App />);

      expect(screen.getByText("0 movies")).toBeInTheDocument();
    }
  );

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

    await userEvent.type(screen.getByRole("textbox"), "inception");

    expect(screen.getByText(/VITE_OMDB_API_KEY/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("searches over https with the configured key and an encoded title", async () => {
    const fetchMock = mockOmdb({ "fast & furious": searchResult });
    render(<App />);

    await userEvent.click(screen.getByRole("textbox"));
    await userEvent.paste("fast & furious");

    expect(await screen.findByText("Inception")).toBeInTheDocument();
    const url = new URL(fetchMock.mock.lastCall[0]);
    expect(url.origin).toBe("https://www.omdbapi.com");
    expect(url.searchParams.get("apikey")).toBe("test-key");
    expect(url.searchParams.get("s")).toBe("fast & furious");
  });
});
