import { NavLink } from "react-router-dom";

export function MarketingFooter() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <NavLink className="brand" to="/">
              <span className="brand-mark">CR</span>
              <span>ClassicRemit</span>
            </NavLink>
            <p className="mt-16">
              A Pesapal-powered remittance platform with SMS pickup codes and agent cash payout across East Africa.
            </p>
          </div>
          <div>
            <h4>Company</h4>
            <div className="footer-links">
              <NavLink to="/">Home</NavLink>
              <NavLink to="/how-it-works">How it works</NavLink>
              <NavLink to="/countries">Countries</NavLink>
              <NavLink to="/contact">Contact</NavLink>
            </div>
          </div>
          <div>
            <h4>Product</h4>
            <div className="footer-links">
              <NavLink to="/fees">Fees</NavLink>
              <NavLink to="/agents">Agents</NavLink>
              <NavLink to="/security">Security</NavLink>
              <NavLink to="/faq">FAQ</NavLink>
            </div>
          </div>
          <div>
            <h4>Legal</h4>
            <div className="footer-links">
              <NavLink to="/security">Privacy policy</NavLink>
              <NavLink to="/security">Terms</NavLink>
              <NavLink to="/security">AML policy</NavLink>
              <NavLink to="/security">Refund policy</NavLink>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} ClassicRemit. All rights reserved.</span>
          <span>Cash pickup MVP. Mobile money and bank deposit coming in phase 2.</span>
        </div>
      </div>
    </footer>
  );
}
