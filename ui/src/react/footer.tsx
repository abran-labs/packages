import IconBrandDiscord from "@tabler/icons-react/icons/IconBrandDiscord";
import IconBrandGithub from "@tabler/icons-react/icons/IconBrandGithub";
import IconBrandYoutube from "@tabler/icons-react/icons/IconBrandYoutube";
import type * as React from "react";

import { cx, type DataAttributes, type LinkComponent, type LinkProps } from "./link.js";

const XIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
  </svg>
);

const RobloxIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" transform="rotate(15 12 12)" />
    <rect x="9.75" y="9.75" width="4" height="4" transform="rotate(15 12 12)" />
  </svg>
);

const SOCIALS = {
  github: { label: "GitHub", icon: <IconBrandGithub stroke={1.8} aria-hidden="true" /> },
  x: { label: "X", icon: <XIcon /> },
  youtube: { label: "YouTube", icon: <IconBrandYoutube stroke={1.8} aria-hidden="true" /> },
  roblox: { label: "Roblox", icon: <RobloxIcon /> },
  discord: { label: "Discord", icon: <IconBrandDiscord stroke={1.8} aria-hidden="true" /> },
};

export type SocialId = keyof typeof SOCIALS;

/** One of the built-in icons, or any other with its own `icon` and `label`. */
export type SocialLink = { href: string } & ({ id: SocialId; label?: string; icon?: never } | { id?: never; label: string; icon: React.ReactNode });

export type FooterLink = { label: string; href: string; linkProps?: LinkProps };

export type FooterPart = "footer" | "rule" | "copyright" | "note" | "side";

export type FooterProps = {
  copyright: React.ReactNode;
  /** The second line, such as "All rights reserved" or a link to the licence. */
  note?: { label: string; href?: string; linkProps?: LinkProps };
  links?: readonly FooterLink[];
  /** Shown in this order. The sites use GitHub, X, YouTube, Roblox, Discord. */
  socials?: readonly SocialLink[];
  linkComponent?: LinkComponent;
  /** Extra attributes for a part, for scripts that look for it. */
  parts?: { readonly [part in FooterPart]?: DataAttributes };
  className?: string;
};

export function Footer({ copyright, note, links = [], socials = [], linkComponent: Link = "a", parts = {}, className }: FooterProps) {
  return (
    <footer {...parts.footer} className={cx("ui-footer", className)}>
      <div {...parts.rule} className="ui-footer__rule" />
      <div className="ui-footer__grid">
        <div className="ui-footer__text">
          <p {...parts.copyright}>{copyright}</p>
          {note ? (
            <p {...parts.note}>
              {note.href ? (
                <Link {...note.linkProps} href={note.href}>
                  {note.label}
                </Link>
              ) : (
                note.label
              )}
            </p>
          ) : null}
        </div>
        {links.length || socials.length ? (
          <div {...parts.side} className="ui-footer__side">
            {links.length ? (
              <nav className="ui-footer__links" aria-label="Footer">
                {links.map((link) => (
                  <Link key={link.href} {...link.linkProps} href={link.href} className={cx("ui-footer__link", link.linkProps?.className)}>
                    {link.label}
                  </Link>
                ))}
              </nav>
            ) : null}
            {socials.length ? (
              <div className="ui-footer__socials">
                {socials.map((social) => {
                  const { label, icon } = social.id ? { ...SOCIALS[social.id], ...(social.label && { label: social.label }) } : social;
                  return (
                    <a key={social.href} href={social.href} target="_blank" rel="noreferrer" className="ui-footer__social" aria-label={label}>
                      {icon}
                    </a>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </footer>
  );
}
