import { IconEyeOff, IconLogout, IconPlugConnected, IconShieldLock } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";

import { themes, type ThemeName } from "../src/index.js";
import { AccountMenu, type AccountRow } from "../src/react/account-menu.js";
import { Button } from "../src/react/button.js";
import { Footer, type SocialLink } from "../src/react/footer.js";
import { Header } from "../src/react/header.js";
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "../src/react/menu.js";
import { Nav, type NavLink } from "../src/react/nav.js";
import { Stars } from "../src/react/stars.js";
import { setSession, setTheme, useTheme } from "./preferences.js";
import Controls from "./sections/controls.js";
import Shell from "./sections/shell.js";
import Surfaces from "./sections/surfaces.js";
import Themes from "./sections/themes.js";

export const pages = {
  "/": { title: "Themes", heading: "One look for every site", lead: "Pick a theme. Everything on the page follows it.", body: Themes },
  "/shell/": { title: "Shell", heading: "Shell", lead: "The bar, profile menu, phone drawer and footer around every page.", body: Shell },
  "/controls/": { title: "Controls", heading: "Controls", lead: "Buttons, menus, fields and dialogs.", body: Controls },
  "/surfaces/": { title: "Surfaces", heading: "Surfaces", lead: "Square, see-through panels, tables and code.", body: Surfaces },
} satisfies Record<string, { title: string; heading: string; lead: string; body: () => ReactNode }>;

export type Path = keyof typeof pages;

export const links: NavLink[] = Object.entries(pages).map(([href, { title }]) => ({ href, label: title }));

export const socials: SocialLink[] = [
  { id: "github", href: "https://github.com/abran-labs" },
  { id: "x", href: "https://x.com/AbranLabs" },
  { id: "youtube", href: "https://www.youtube.com/channel/UC0hfIt7GFnGCer6tYnYsCag" },
  { id: "roblox", href: "https://www.roblox.com/users/2373175020" },
  { id: "discord", href: "https://discord.com/users/563879454493900821" },
];

export const user = { name: "Suna", username: "SunaRBX", avatarUrl: "/avatar.svg" };

export const useAccountRows = (): AccountRow[] => {
  const [streamer, setStreamer] = useState(false);
  return [
    { id: "agent", label: "Claude Code connected", icon: <IconPlugConnected aria-hidden="true" />, online: true, href: "#agent" },
    { id: "streamer", label: "Streamer mode", icon: <IconEyeOff aria-hidden="true" />, checked: streamer, onCheckedChange: setStreamer },
    { id: "admin", label: "Admin", icon: <IconShieldLock aria-hidden="true" />, href: "#admin" },
    { id: "logout", label: "Log out", icon: <IconLogout aria-hidden="true" />, onSelect: () => setSession("guest") },
  ];
};

function ThemePicker() {
  const theme = useTheme();
  return (
    <Menu>
      <MenuTrigger asChild>
        <Button size="large">
          <span className="g-dot" />
          {themes.find(({ name }) => name === theme)?.label}
        </Button>
      </MenuTrigger>
      <MenuContent align="end">
        <MenuRadioGroup value={theme} onValueChange={(name) => setTheme(name as ThemeName)}>
          {themes.map(({ name, label }) => (
            <MenuRadioItem key={name} value={name}>
              <span className="g-dot" data-ui-theme={name} />
              {label}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}

export function App({ path }: { path: Path }) {
  const { heading, lead, body: Body } = pages[path];
  return (
    <>
      <Stars />
      <div className="g-page">
        <Header
          nav={<Nav links={links} pathname={path} />}
          account={
            <AccountMenu
              prerendered
              user={user}
              rows={useAccountRows()}
              links={links}
              pathname={path}
              login={{
                href: "?session=user",
                linkProps: {
                  onClick: (event) => {
                    event.preventDefault();
                    setSession("user");
                  },
                },
              }}
            />
          }
        />
        <main className="g-main">
          <div className="g-intro">
            <div>
              <h1 className={path === "/" ? "ui-wordmark" : undefined}>{heading}</h1>
              <p>{lead}</p>
            </div>
            <ThemePicker />
          </div>
          <Body />
        </main>
        <Footer
          copyright="© 2026 Abran Labs"
          note={{ label: "MIT licensed", href: "https://opensource.org/license/mit" }}
          links={[{ label: "Without React", href: "/plain/" }]}
          socials={socials}
        />
      </div>
    </>
  );
}
