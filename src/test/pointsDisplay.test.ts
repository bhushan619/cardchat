import { createElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { formatCompactPoints, pointsText } from "@/components/PointsAmount";
import { faceValueLabel, perUnitLabel } from "@/lib/cardCurrency";
import { pointsLabel } from "@/lib/newUserReward";
import { QuoteHero } from "@/components/customer/sell/SellParts";

afterEach(cleanup);

describe("points and card-currency display", () => {
  it("uses the Figma-style compact points formatting on chart axes", () => {
    expect(formatCompactPoints(90_100)).toBe("90k");
    expect(formatCompactPoints(119_500)).toBe("120k");
    expect(formatCompactPoints(176_800)).toBe("177k");
  });

  it("keeps card face values in the selected card currency", () => {
    expect(perUnitLabel("USD")).toBe("per $1");
    expect(faceValueLabel("USD", 100)).toBe("$100");
    expect(perUnitLabel("CAD")).toBe("per ₵1");
    expect(faceValueLabel("CAD", 100)).toBe("₵100");
  });

  it("uses points wording where an icon cannot be embedded", () => {
    expect(pointsText(176800)).toBe("176,800 points");
    expect(pointsLabel(8000)).toBe("8,000 points");
  });

  it("labels the calculator estimate and current unit rate as points", () => {
    render(createElement(QuoteHero, { quote: { brand: 0, value: 100, format: 0, currency: 3, rate: 1587, total: 158700 } }));
    expect(screen.getByText("Estimated Points")).toBeVisible();
    expect(screen.getByText(/Current Points/)).toHaveTextContent("per ₵1");
    expect(screen.queryByText(/Estimated Payout Amount|Current Estimate/)).not.toBeInTheDocument();
  });
});
