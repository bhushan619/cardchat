import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import Index from "@/pages/Index";

function Destination() {
  const location = useLocation();
  return <output aria-label="Destination">{location.pathname}{location.search}</output>;
}

describe("landing page customer entry", () => {
  it("starts V2 at the splash instead of skipping onboarding", () => {
    render(<MemoryRouter><Index /><Destination /></MemoryRouter>);
    fireEvent.click(screen.getByRole("link", { name: "Customer App V2" }));
    expect(screen.getByLabelText("Destination").textContent).toBe("/customer/auth-v2?step=splash");
  });
});