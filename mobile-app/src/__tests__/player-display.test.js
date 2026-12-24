import { formatMarketValue, positionCode } from "@/src/utils/playerDisplay";

test("market values are shortened whatever form they were stored in", () => {
  expect(formatMarketValue("15000000", "€")).toBe("€15m");
  expect(formatMarketValue("42.5", "million €")).toBe("€42.5m");
  expect(formatMarketValue("42,5 Mio. €")).toBe("€42.5m");
  expect(formatMarketValue("€180.00m")).toBe("€180m");
  expect(formatMarketValue("1.200.000", "€")).toBe("€1.2m");
  expect(formatMarketValue("€800k")).toBe("€800k");
  expect(formatMarketValue("", "€")).toBe("–");
});

test("positions have a short form", () => {
  expect(positionCode("Centre Midfielder")).toBe("MF");
  expect(positionCode(undefined)).toBe("–");
});
