import { Link } from 'react-router';
import Brand from './Brand.jsx';
import Icon from './Icon.jsx';
import { links, site } from '../data/site.js';
import { menuServices } from '../data/navigation.js';
import { industries } from '../data/industries.js';
import useToday from '../hooks/useToday.js';

const clientTools = [
  { href: links.portal, label: 'Client Portal Login', icon: 'lock' },
  { href: links.payment, label: 'Pay My Fee', icon: 'card' },
  { href: links.schedule, label: 'Schedule an Appointment', icon: 'calendar' },
];

// The Visit block (mailing address and fax) is hidden for now. Set this to true to show it
// again, below Clients. The Contact page still shows both.
const showVisitDetails = false;

export default function Footer() {
  const year = useToday().getFullYear();

  return (
    <footer className="site-footer surface-dark">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Brand />
            <p className="footer-slogan">{site.slogan}</p>
            <ul className="footer-links footer-icons">
              <li>
                <a href={site.phone.href}>
                  <Icon name="phone" />
                  {site.phone.display}
                </a>
              </li>
              <li>
                <a href={`mailto:${site.email}`}>
                  <Icon name="mail" />
                  {site.email}
                </a>
              </li>
            </ul>
            <ul className="footer-social">
              <li>
                <a href={links.linkedin} target="_blank" rel="noopener noreferrer" aria-label="CPA Tax Adviser on LinkedIn">
                  <Icon name="linkedin" />
                </a>
              </li>
              <li>
                <a href={links.x} target="_blank" rel="noopener noreferrer" aria-label="CPA Tax Adviser on X">
                  <Icon name="x" />
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="footer-title">Services</h2>
            <ul className="footer-links">
              {menuServices.map(({ to, label }) => (
                <li key={to}>
                  <Link to={to}>{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            {/* Each goes to the industry's card on the Industries page, which highlights it. */}
            <h2 className="footer-title">Industries</h2>
            <ul className="footer-links">
              {industries.map((industry) => (
                <li key={industry.id}>
                  <Link to={`/industries#${industry.id}`}>{industry.title}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="footer-title">Clients</h2>
            <ul className="footer-links footer-icons">
              {clientTools.map(({ href, label, icon }) => (
                <li key={label}>
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    <Icon name={icon} />
                    {label}
                  </a>
                </li>
              ))}
            </ul>

            {showVisitDetails && (
              <>
                <h2 className="footer-title footer-title-spaced">Visit</h2>
                <ul className="footer-links footer-icons">
                  <li>
                    <Icon name="pin" />
                    <span>
                      {site.address[0]}
                      <br />
                      {site.address[1]}
                    </span>
                  </li>
                  <li>
                    <Icon name="file" />
                    <span>Fax {site.fax}</span>
                  </li>
                </ul>
              </>
            )}
          </div>
        </div>

        <div className="footer-bottom">
          <div className="footer-legal">
            <p>
              &copy; {year} {site.name}. All rights reserved. South Carolina
              licensed CPA firm serving clients nationwide, in {site.languages}.
            </p>
            <ul>
              <li>
                <Link to="/privacy">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/disclaimer">Disclaimer</Link>
              </li>
            </ul>
          </div>
          <p className="disclaimer">
            Website designed and developed by{' '}
            <a href={links.designer} target="_blank" rel="noopener noreferrer">
              Milta Accounting Services
            </a>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
