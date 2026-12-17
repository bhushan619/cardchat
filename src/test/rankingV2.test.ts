import { describe, expect, it } from "vitest";
import {
  bestFinish, compactVolume, gapToTenth, highestAward, ME_ALIAS, MY_HISTORY, ordinal, rankTraders,
  roundLabel, ROUND_TRADERS, tierProgress, tierReward, top10Finishes, totalTimes, volumeAwards,
} from "@/lib/rankingV2";

describe("new leaderboard rules", () => {
  it("pays the volume tier reward shown in the rules", () => {
    expect(tierReward(1_999_999)).toBe(0);
    expect(tierReward(2_000_000)).toBe(10_000);
    expect(tierReward(7_280_400)).toBe(50_000);
    expect(tierReward(10_000_000)).toBe(100_000);
    expect(tierReward(19_864_000)).toBe(100_000);
    expect(tierReward(22_160_400)).toBe(170_000);
  });
  it("leaves traders with no volume unranked and breaks ties by who got there first", () => {
    const ranked = rankTraders([
      { alias: "LATE", volume: 500, reachedAt: 2 },
      { alias: "NONE", volume: 0 },
      { alias: "EARLY", volume: 500, reachedAt: 1 },
    ]);
    expect(ranked.map((t) => t.alias)).toEqual(["EARLY", "LATE"]);
  });
  it("puts the customer 18th, 10,394,600 behind 10th place", () => {
    const ranked = rankTraders(ROUND_TRADERS);
    expect(ranked.find((t) => t.alias === ME_ALIAS)?.rank).toBe(18);
    expect(gapToTenth(ranked, ME_ALIAS)).toBe(10_394_600);
    expect(gapToTenth(ranked, ranked[2].alias)).toBeNull();
  });
  it("measures progress to the next tier", () => {
    expect(tierProgress(0)).toMatchObject({ percent: 0, remaining: 2_000_000 });
    expect(tierProgress(7_280_400)).toMatchObject({ percent: 72, remaining: 2_719_600 });
    expect(tierProgress(25_000_000)).toMatchObject({ next: null, percent: 100 });
  });
  it("splits each month into two rounds", () => {
    expect(roundLabel({ year: 2026, month: 11, half: 1 })).toBe("01-Dec-2026 – 15-Dec-2026");
    expect(roundLabel({ year: 2026, month: 10, half: 2 })).toBe("16-Nov-2026 – 30-Nov-2026");
    expect(roundLabel({ year: 2026, month: 7, half: 2 })).toBe("16-Aug-2026 – 31-Aug-2026");
  });
  it("counts past awards by tier and by Top 10 place", () => {
    const awards = volumeAwards(MY_HISTORY);
    expect(totalTimes(awards)).toBe(16);
    expect(awards.map((a) => a.times)).toEqual([2, 2, 2, 3, 3, 4]);
    const finishes = top10Finishes(MY_HISTORY);
    expect(totalTimes(finishes)).toBe(8);
    expect(finishes.map((f) => f.times)).toEqual([3, 1, 1, 0, 1, 0, 1, 0, 0, 1]);
    expect(highestAward(MY_HISTORY)?.threshold).toBe(20_000_000);
    expect(bestFinish(MY_HISTORY)).toMatchObject({ rank: 1, times: 3 });
  });
  it("formats volumes and places", () => {
    expect(compactVolume(608_360_675)).toBe("608.36M");
    expect(compactVolume(2_000_000)).toBe("2M");
    expect([1, 2, 3, 4, 11, 22].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "22nd"]);
  });
});
