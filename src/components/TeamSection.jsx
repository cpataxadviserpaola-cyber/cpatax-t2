import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import Icon from './Icon.jsx';
import Registered from './Registered.jsx';
import SectionHead from './SectionHead.jsx';
import { team } from '../data/team.js';
import { asset } from '../utils/asset.js';

const founder = team.find((person) => person.featured);
const coreMembers = team.filter((person) => !person.featured && !person.outsourced);
const outsourcedMembers = team.filter((person) => person.outsourced);

// Team: the founder in a dark spotlight card with her portrait, then the rest of the team as
// profile cards, two to a row, and the outsourced team in a simple open row below.
// "Read bio" opens the person's full bio in a modal window.
export default function TeamSection({ id, soft = false, showAboutLink = false }) {
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);
  const [selected, setSelected] = useState(null);

  // Remember which button opened the window so focus can return to it on close
  // (browsers such as Safari don't focus a button when it is clicked).
  const openBio = (person, event) => {
    triggerRef.current = event.currentTarget;
    setSelected(person);
  };

  const onBioClosed = () => {
    setSelected(null);
    triggerRef.current?.focus();
  };

  // Open the window once its content has rendered.
  useEffect(() => {
    if (selected && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [selected]);

  const closeBio = () => dialogRef.current?.close();

  return (
    <section className={`section team${soft ? ' section-white' : ''}`} id={id}>
      <div className="container">
        <div className="section-head-row">
          <SectionHead eyebrow="Meet our team" title={<>The People Behind <em>Your Numbers</em></>}>
            Get to know the people who will work on your taxes and books.
          </SectionHead>
          {showAboutLink && (
            <Link className="btn btn-outline" to="/about">
              About Our Firm
              <Icon name="arrow" />
            </Link>
          )}
        </div>

        <article className="spotlight surface-dark reveal">
          <div className="spotlight-copy">
            <p className="team-role">{founder.role}</p>
            <h3 className="spotlight-name">
              {founder.name}
              {founder.credentials && (
                <span>
                  , <Registered>{founder.credentials}</Registered>
                </span>
              )}
            </h3>
            <blockquote className="team-quote">
              <p>{founder.highlight}</p>
            </blockquote>
            <p className="spotlight-intro">{founder.bio[0]}</p>
            <ul className="spotlight-facts" aria-label="Credentials and experience">
              {founder.facts.map((fact) => (
                <li key={fact}>
                  <Icon name="check" />
                  {fact}
                </li>
              ))}
            </ul>
            <div className="spotlight-actions">
              <PersonAction action={founder.action} className="btn btn-gold" />
              <button className="btn btn-ghost-light" type="button" aria-haspopup="dialog" onClick={(event) => openBio(founder, event)}>
                Read Full Bio
              </button>
            </div>
          </div>
          <div className="spotlight-photo">
            <Avatar person={founder} />
          </div>
        </article>

        <ul className="people reveal">
          {coreMembers.map((person) => (
            <PersonCard key={person.id} person={person} onOpen={openBio} />
          ))}
        </ul>

        {outsourcedMembers.length > 0 && (
          <div className="outsourced-section reveal">
            <div className="section-head-row">
              <SectionHead
                eyebrow="Specialized support"
                title={<>Our <em>Outsourced Team</em></>}
              >
                Trusted professionals and specialists who collaborate closely with our firm to support client accounts.
              </SectionHead>
            </div>

            {/* The outsourced team keeps the simple layout: round avatar, name, role, "Read Bio". */}
            <ul className="crew reveal">
              {outsourcedMembers.map((person) => (
                <li className="crew-member" key={person.id}>
                  <Avatar person={person} small />
                  <h3>{person.name}</h3>
                  <p className="member-role">{person.role}</p>
                  <button className="member-more crew-more" type="button" aria-haspopup="dialog" onClick={(event) => openBio(person, event)}>
                    Read Bio<span className="sr-only"> of {person.name}</span>
                    <Icon name="arrow" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="team-strip reveal">
          <Icon name="award" />
          <span>
            <strong>A South Carolina Minority/Women-Owned Business Enterprise.</strong> Our team
            serves clients nationwide, in English and Spanish.
          </span>
        </p>
      </div>

      {/* Clicking the dim backdrop (the dialog element itself) closes the window. */}
      <dialog
        ref={dialogRef}
        className="bio-dialog"
        aria-labelledby="bio-title"
        onClose={onBioClosed}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeBio();
        }}
      >
        {selected && <Bio person={selected} onClose={closeBio} />}
      </dialog>
    </section>
  );
}

function Bio({ person, onClose }) {
  return (
    <div className="bio-inner">
      <div className="bio-head">
        <Avatar person={person} small />
        <div>
          <h2 id="bio-title">
            {person.name}
            {person.credentials && (
              <span>
                , <Registered>{person.credentials}</Registered>
              </span>
            )}
          </h2>
          <p className="member-role">{person.role}</p>
        </div>
        <button className="bio-close" type="button" onClick={onClose}>
          <Icon name="close" />
          <span className="sr-only">Close</span>
        </button>
      </div>
      <blockquote className="team-quote">
        <p>{person.highlight}</p>
      </blockquote>
      {person.bio.map((paragraph, number) => (
        <p className="bio-text" key={number}>
          {paragraph}
        </p>
      ))}
      <p className="label">Focus areas</p>
      <ul className="team-focus">
        {person.focus.map((area) => (
          <li key={area}>{area}</li>
        ))}
      </ul>
      <PersonAction action={person.action} />
    </div>
  );
}

function PersonAction({ action, className = 'btn btn-primary' }) {
  const content = (
    <>
      {action.label}
      <Icon name={action.external ? 'external' : 'arrow'} />
    </>
  );
  if (action.external) {
    return (
      <a className={className} href={action.href} target="_blank" rel="noopener noreferrer">
        {content}
      </a>
    );
  }
  return (
    <Link className={className} to={action.href}>
      {content}
    </Link>
  );
}

// A team member's profile card: the portrait in a gold frame rising above the card, and beside it
// the role, name, quote and focus areas. The whole card opens the bio (the button's hit area
// covers it), while the button stays the one thing to tab to.
function PersonCard({ person, onOpen }) {
  return (
    <li className="person">
      <div className="person-media">
        <Portrait person={person} />
      </div>
      <div className="person-body">
        <p className="member-role">{person.role}</p>
        <h3>{person.name}</h3>
        <p className="person-quote">{person.highlight}</p>
        <ul className="person-focus" aria-label={`${person.name}'s focus areas`}>
          {person.focus.map((area) => (
            <li key={area}>{area}</li>
          ))}
        </ul>
        <button className="member-more" type="button" aria-haspopup="dialog" onClick={(event) => onOpen(person, event)}>
          Read Bio<span className="sr-only"> of {person.name}</span>
          <span className="member-more-icon" aria-hidden="true">
            <Icon name="arrow" />
          </span>
        </button>
      </div>
    </li>
  );
}

// A card's picture: the full portrait cropped around the face, zoomed in for photos taken from
// further away (photoZoom). Without a photo, the person's initials on a wine monogram tile.
function Portrait({ person }) {
  if (!person.photo) {
    return (
      <span className="member-photo is-monogram" aria-hidden="true">
        {person.initials}
      </span>
    );
  }
  const zoom = person.photoZoom ? { '--photo-zoom': person.photoZoom } : undefined;
  return (
    <span className="member-photo" style={zoom}>
      <img src={asset(person.photo)} alt={`${person.name}, ${person.role}`} loading="lazy" decoding="async" />
    </span>
  );
}

// The person's photo if one is set (the square headshot when small), otherwise their
// initials on a wine disc. Photos sit well down the page, so they load as it scrolls.
function Avatar({ person, small = false }) {
  const className = small ? 'member-avatar' : 'founder-avatar';
  if (person.photo) {
    const src = small ? person.avatar ?? person.photo : person.photo;
    return (
      <img
        className={className}
        src={asset(src)}
        alt={`${person.name}, ${person.role}`}
        loading="lazy"
        decoding="async"
      />
    );
  }
  return (
    <span className={`${className} is-initials`} aria-hidden="true">
      {person.initials}
    </span>
  );
}
