import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "@/components/wedflow/PolicyPage";

export const Route = createFileRoute("/refund-policy")({
  head: () => ({ meta: [
    { title: "Refund Policy — Bandhan AI" },
    { name: "description", content: "Learn how Bandhan AI's sample checkout and test receipts relate to payments and refunds." },
    { property: "og:title", content: "Refund Policy — Bandhan AI" },
    { property: "og:description", content: "The current checkout is test-only: no real payment is collected and no live refund is processed." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: RefundPolicy,
});

function RefundPolicy() {
  return <PolicyPage title="Refund Policy" intro="Bandhan AI currently offers a sample checkout, not live payment processing." sections={[
    { title: "1. Test payments only", text: "The current checkout does not collect real money or card details. UPI verification, payment-method selection and receipts are simulated. A test receipt is not proof of a purchase or an entitlement to a live service." },
    { title: "2. Refunds in the prototype", text: "Because the prototype does not collect funds, there is no real payment to refund. Displayed prices demonstrate the intended offer; completing a sample checkout does not create a financial transaction." },
    { title: "3. If you believe you were charged", text: "Contact us through the Contact Us form with a brief description. Do not send card numbers, passwords, OTPs or bank credentials. Check the transaction with your payment provider; this prototype cannot reverse an external transaction." },
    { title: "4. Future paid services", text: "Before enabling live payments, Bandhan AI will need to publish reviewed purchase, cancellation and refund terms, including eligibility and processing arrangements. No refund window or guarantee is offered by this draft." },
  ]} />;
}