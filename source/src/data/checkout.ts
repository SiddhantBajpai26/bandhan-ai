// Mock checkout (PRD §26.9 / FR-21). Permanently test mode: never collects card data,
// no gateway credentials. A backend replaces saveSubscription with a real write.
export type PaidPlanId = "pro";
export type PaymentMethod = "upi" | "card" | "netbanking" | "wallet";

export const paidPlans: Record<PaidPlanId, { name: string; amount: number; sub: string }> = {
  pro: { name: "Pro", amount: 4999, sub: "per wedding, one-time" },
};

export type Billing = {
  fullName: string; email: string; phone: string; address: string; city: string; state: string; pin: string;
};

export type Subscription = {
  id: string; plan: PaidPlanId; amount: number; method: PaymentMethod; billing: Billing;
  status: "test_paid"; createdAt: string;
};

export function validateBilling(b: Billing): Partial<Record<keyof Billing, string>> {
  const e: Partial<Record<keyof Billing, string>> = {};
  if (b.fullName.trim().length < 2) e.fullName = "Enter your full name";
  if (!/^\S+@\S+\.\S+$/.test(b.email)) e.email = "Enter a valid email";
  if (!/^[6-9]\d{9}$/.test(b.phone.replace(/\D/g, "").slice(-10)) || b.phone.replace(/\D/g, "").length < 10) e.phone = "Enter a 10-digit mobile number";
  if (b.address.trim().length < 3) e.address = "Enter your address";
  if (b.city.trim().length < 2) e.city = "Enter your city";
  if (!b.state) e.state = "Choose your state";
  if (!/^\d{6}$/.test(b.pin)) e.pin = "PIN must be 6 digits";
  return e;
}

const KEY = "wedflow.subscription";
export function saveSubscription(s: Omit<Subscription, "id" | "status" | "createdAt">): Subscription {
  const full: Subscription = { ...s, id: "TEST-" + Date.now().toString(36).toUpperCase(), status: "test_paid", createdAt: new Date().toISOString() };
  localStorage.setItem(KEY, JSON.stringify(full));
  return full;
}

export const formatINR = (n: number) => "₹" + n.toLocaleString("en-IN");
