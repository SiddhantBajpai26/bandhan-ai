import { describe, expect, it } from "vitest";
import { contactSchema } from "./contact-schema";
const entry = { name: "Test Person", email: "test@example.com", phone: "", enquiry_type: "Big wedding", message: "A wedding planning enquiry", website: "" };
describe("contact validation", () => {
  it("accepts an enquiry without an optional phone", () => expect(contactSchema.safeParse(entry).success).toBe(true));
  it("rejects an invalid email", () => expect(contactSchema.safeParse({ ...entry, email: "invalid" }).success).toBe(false));
  it("rejects empty messages", () => expect(contactSchema.safeParse({ ...entry, message: "" }).success).toBe(false));
  it("rejects the bot field", () => expect(contactSchema.safeParse({ ...entry, website: "spam" }).success).toBe(false));
});