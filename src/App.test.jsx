import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "./App";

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
