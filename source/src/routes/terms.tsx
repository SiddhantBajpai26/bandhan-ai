import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "@/components/wedflow/PolicyPage";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [
    { title: "Terms of Use — Bandhan AI" },
    { name: "description", content: "Basic terms for using Bandhan AI, a wedding-planning prototype being developed and expanded." },
    { property: "og:title", content: "Terms of Use — Bandhan AI" },
    { property: "og:description", content: "Understand prototype limitations, responsible use and your control over wedding planning decisions." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Terms,
});

function Terms() {
  return <PolicyPage title="Terms of Use" intro="These basic terms describe how to use the Bandhan AI wedding-planning prototype responsibly." sections={[
    { title: "1. About the prototype", text: "Bandhan AI is an early-stage wedding-planning idea being tested as a prototype, with plans to develop and expand it further. Sign-in, Google sign-in, verification codes, wedding records and checkout currently include simulated behaviour. They should not be relied on as production services." },
    { title: "2. Your planning decisions", text: "Impact previews and recovery suggestions are planning aids, not guarantees of vendor availability, costs or wedding outcomes. Review dates, estimates and proposed changes yourself. Nothing in the demo replaces agreements with your vendors or families." },
    { title: "3. Responsible use", text: "Use the prototype for lawful purposes. Do not attempt unauthorised access, submit harmful content or interfere with the service. Use sample information in demo forms rather than sensitive guest, financial or identity information." },
    { title: "4. Content and third parties", text: "Respect rights in photos, logos and other content. Links to external services are provided for convenience; those services have their own terms. Bandhan AI does not book vendors or enter contracts on your behalf." },
    { title: "5. Availability and updates", text: "The prototype may change or be unavailable while it is being developed. Demo data may be reset or lost. Features labelled Coming soon are not currently available. Any future live service or paid offer will need reviewed terms before launch." },
  ]} />;
}