import { Link } from "@tanstack/react-router";
import { Facebook, Instagram, Youtube } from "lucide-react";
import { Logo } from "@/components/wedflow/status";

export function SiteFooter() {
  return (
      <footer className="border-t bg-card">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 pb-8 pt-14 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 font-medium">Where every bond stays on track</p>
            <div className="mt-6 rounded-2xl bg-primary p-6 text-primary-foreground md:p-7">
              <p className="text-xl font-semibold">More features coming soon!</p>
              <p className="mt-2 text-sm leading-relaxed text-primary-foreground/85">Keep your lehengas and sherwanis ready. We're adding more ways for AI to keep every ritual, vendor and family member in step. ✨</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-3">
            <div>
              <p className="font-semibold">Site</p>
              <ul className="mt-4 space-y-3 text-muted-foreground">
                <li><Link to="/" className="hover:text-primary">Home</Link></li>
                <li><a href="/#features" className="hover:text-primary">Features</a></li>
                <li><a href="/#how" className="hover:text-primary">How it works</a></li>
                <li><Link to="/pricing" className="hover:text-primary">Pricing</Link></li>
                <li><Link to="/contact" className="hover:text-primary">Contact Us</Link></li>
                <li><Link to="/login" className="hover:text-primary">Log in</Link></li>
              </ul>
            </div>
            <div>
              <p className="font-semibold">Legal</p>
              <ul className="mt-4 space-y-3 text-muted-foreground">
                <li><Link to="/terms" className="hover:text-primary">Terms of Use</Link></li>
                <li><Link to="/refund-policy" className="hover:text-primary">Refund Policy</Link></li>
                <li><Link to="/privacy-policy" className="hover:text-primary">Privacy Policy</Link></li>
                <li>Data Deletion</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-primary">Contacts</p>
              <ul className="mt-4 space-y-3 text-muted-foreground">
                <li>hello@bandhan.ai</li><li>Jaipur · Mumbai · Bengaluru</li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 border-t px-5 py-6 text-sm text-muted-foreground sm:flex-row">
          <p>© 2026 Bandhan AI · Early-stage prototype. All rights reserved.</p>
          <div className="flex gap-4">
            <span aria-label="Instagram" className="hover:text-primary"><Instagram className="h-5 w-5" /></span>
            <span aria-label="YouTube" className="hover:text-primary"><Youtube className="h-5 w-5" /></span>
            <span aria-label="Facebook" className="hover:text-primary"><Facebook className="h-5 w-5" /></span>
          </div>
        </div>
      </footer>
  );
}
