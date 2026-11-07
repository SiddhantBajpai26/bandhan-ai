import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(100),
  email: z.string().trim().email("Enter a valid email address").max(254),
  phone: z.string().trim().max(25).refine((v) => !v || /^\+?[\d ()-]{7,25}$/.test(v), "Enter a valid phone number"),
  enquiry_type: z.enum(["Big wedding", "Couple or family", "Planner", "Other"]),
  message: z.string().trim().min(10, "Tell us a little more (at least 10 characters)").max(2000),
  website: z.string().max(0, "Unable to submit this enquiry"),
});