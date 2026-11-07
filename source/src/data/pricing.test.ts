import { describe, expect, it } from "vitest";
import { paidPlans } from "./checkout";
import { guestPortalAvailable, proOriginalPrice } from "./pricing";

describe("approved pricing", () => {
  it("charges 4999 for Pro in the sample checkout", () => expect(paidPlans.pro.amount).toBe(4999));
  it("uses 10999 as the Pro comparison price", () => expect(proOriginalPrice).toBe(10999));
  it("keeps guest portal unavailable until launch", () => expect(guestPortalAvailable).toBe(false));
});