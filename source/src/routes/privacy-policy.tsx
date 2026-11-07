import { createFileRoute } from "@tanstack/react-router";
import { PolicyPage } from "@/components/wedflow/PolicyPage";

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({ meta: [
    { title: "Privacy Policy — Bandhan AI" },
    { name: "description", content: "How the Bandhan AI prototype handles browser demo data and Contact Us enquiries." },
    { property: "og:title", content: "Privacy Policy — Bandhan AI" },
    { property: "og:description", content: "Read about locally saved demo information, stored contact enquiries and privacy requests." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PrivacyPolicy,
});

function PrivacyPolicy() {
  return <PolicyPage title="Privacy Policy" intro="This draft explains the information handled by the current Bandhan AI prototype, rather than promising features that are not connected yet." sections={[
    { title: "1. Demo information in your browser", text: "Demo account details, wedding edits, planner requests and sample billing information may be saved in your browser's local storage. This is not a secure production account system or shared wedding database. Avoid entering sensitive personal or financial information." },
    { title: "2. Contact Us enquiries", text: "When you submit the Contact Us form, your name, email, optional phone number, enquiry type and message are stored in the backend to handle your enquiry. These records are not publicly readable through the app. Submit only information needed for your question." },
    { title: "3. Hosting and external services", text: "The app uses hosting and media delivery services to serve pages, photos and videos. External links may open services with their own privacy practices. The demo Google button is simulated and does not sign you into Google; sample payment options do not connect to a payment gateway." },
    { title: "4. Managing your information", text: "You can clear locally saved demo information through your browser's site-data settings. For a request about a stored contact enquiry, use the Contact Us form and identify the original enquiry without including passwords or financial credentials. Clearing browser data does not delete an enquiry stored in the backend." },
    { title: "5. Security, retention and changes", text: "Do not treat this prototype as a place to store confidential guest lists or documents. Commercial data-retention periods, operational access procedures and privacy obligations still require review before launch. This draft will need updating as real authentication and wedding storage are introduced." },
  ]} />;
}