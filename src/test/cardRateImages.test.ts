import { describe, expect, it } from "vitest";
import { cardImageFor, DEFAULT_CARD_RATE_IMAGES, estimateShadeVars, trendShadeVars, validateCardRateImage, type CardRateImage } from "@/lib/cardRateImages";

const list = DEFAULT_CARD_RATE_IMAGES;
const record = (cardType: string, extra: Partial<CardRateImage> = {}): CardRateImage =>
  ({ ...list[0], id: cardType, cardType, ...extra });

describe("card rate images", () => {
  it("uses one card type image for every card whose name starts with it", () => {
    expect(cardImageFor("iTunes US", list).cardType).toBe("iTunes");
    expect(cardImageFor("iTunes UK", list).cardType).toBe("iTunes");
  });
  it("prefers the most specific card type", () => {
    expect(cardImageFor("iTunes UK", [...list, record("iTunes UK")]).cardType).toBe("iTunes UK");
  });
  it("falls back to the default image for unknown or inactive card types", () => {
    expect(cardImageFor("Nike", list).cardType).toBe("default");
    expect(cardImageFor("iTunes US", list.map(r => r.cardType === "iTunes" ? { ...r, active: false } : r)).cardType).toBe("default");
    expect(cardImageFor("Nike", []).cardType).toBe("default");
  });
  it("rejects duplicate names, missing images and invalid shades", () => {
    const ok = { cardType: "Nike", image: "data:image/png;base64,AA", trendShade: "#112233", estimateShade: "#445566" };
    expect(validateCardRateImage(ok, list)).toBeNull();
    expect(validateCardRateImage({ ...ok, cardType: "itunes" }, list)).toMatch(/already/);
    expect(validateCardRateImage({ ...ok, cardType: "itunes" }, list, "itunes")).toBeNull();
    expect(validateCardRateImage({ ...ok, image: "" }, list)).toMatch(/image/);
    expect(validateCardRateImage({ ...ok, trendShade: "red" }, list)).toMatch(/Trend/);
    expect(validateCardRateImage({ ...ok, estimateShade: "#12" }, list)).toMatch(/Estimate/);
  });
  it("turns the chosen colours into section shades", () => {
    expect(trendShadeVars("#ff0000")).toEqual({ "--card-hue": 0, "--card-sat": 1 });
    expect(trendShadeVars("#808080")).toEqual({ "--card-hue": 0, "--card-sat": 0 });
    expect((estimateShadeVars("#ffffff") as Record<string, string>)["--sell-deck"]).toContain("42%");
  });
});
