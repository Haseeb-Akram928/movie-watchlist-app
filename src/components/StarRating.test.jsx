import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import StarRating from "./StarRating";

describe("StarRating", () => {
  it("can be used with the keyboard", async () => {
    const onSetRating = vi.fn();
    render(<StarRating maxRating={10} onSetRating={onSetRating} />);

    await userEvent.tab();
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");

    expect(onSetRating).toHaveBeenCalledWith(2);
    const star = screen.getByRole("button", { name: "Rate 2 out of 10" });
    expect(star).toHaveAttribute("aria-pressed", "true");
  });

  it("works without an onSetRating callback", async () => {
    const onError = vi.fn((e) => e.preventDefault());
    window.addEventListener("error", onError, { once: true });
    render(<StarRating />);

    await userEvent.click(screen.getAllByRole("button")[3]);

    expect(screen.getByText("4")).toBeInTheDocument();
    expect(onError).not.toHaveBeenCalled();
    window.removeEventListener("error", onError);
  });

  it("draws empty stars with a valid stroke width", () => {
    const { container } = render(<StarRating maxRating={1} />);

    expect(container.querySelector("path")).toHaveAttribute(
      "stroke-width",
      "2"
    );
  });
});
