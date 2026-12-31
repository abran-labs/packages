import { useState, type ReactNode } from "react";

import { AccountMenu } from "../../src/react/account-menu.js";
import { Avatar } from "../../src/react/avatar.js";
import { Button } from "../../src/react/button.js";
import { Footer } from "../../src/react/footer.js";
import { Nav, NavTabs } from "../../src/react/nav.js";
import { Sheet, SheetContent, SheetTrigger } from "../../src/react/sheet.js";
import { links, socials, useAccountRows, user } from "../app.js";
import { setSession, useSession } from "../preferences.js";

function Example({ title, note, theme, children }: { title: string; note?: string; theme?: string; children: ReactNode }) {
  return (
    <section className="g-section" data-ui-theme={theme}>
      <h2>{title}</h2>
      {note ? <p>{note}</p> : null}
      <div className="ui-panel g-stage">{children}</div>
    </section>
  );
}

const ranges = ["24 hours", "7 days", "30 days", "1 year"].map((label) => ({ value: label, label }));

export default function Shell() {
  const session = useSession();
  const [range, setRange] = useState("7 days");
  const rows = useAccountRows();
  return (
    <>
      <Example title="Profile menu" note="The menu in the top right corner of this page. On a phone it is a drawer with the site's links in it.">
        <Button variant="accent" onClick={() => setSession(session === "guest" ? "user" : "guest")}>
          {session === "guest" ? "Log in" : "Log out"}
        </Button>
      </Example>
      <Example title="Inside another theme" note="Menus and drawers take the theme of the button that opened them." theme="blood">
        <AccountMenu user={user} rows={rows} links={links} pathname="/shell/" />
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="accent">Open drawer</Button>
          </SheetTrigger>
          <SheetContent title="Menu">
            <div className="ui-sheet__list">
              <a className="ui-sheet__link" href="/shell/" aria-current="page">
                Current page
              </a>
              <a className="ui-sheet__link" href="/controls/">
                Other page
              </a>
            </div>
          </SheetContent>
        </Sheet>
      </Example>
      <Example title="Bar with links">
        <Nav links={links} pathname="/shell/" aria-label="Example" density="compact" />
      </Example>
      <Example title="Bar with buttons">
        <NavTabs aria-label="Time range" density="compact" tabs={ranges} value={range} onValueChange={setRange} />
      </Example>
      <Example title="Avatar" note="Initials take over when there is no picture or it fails to load.">
        <Avatar name={user.name} src={user.avatarUrl} />
        <Avatar name="Abran Labs" />
        <Avatar name="Missing Picture" src="/missing.png" />
      </Example>
      <section className="g-section">
        <h2>Footers</h2>
        <Footer copyright="© 2026 AbranLabs" note={{ label: "All rights reserved" }} links={[{ label: "Status", href: "#status" }, { label: "Terms", href: "#terms" }, { label: "Privacy", href: "#privacy" }]} socials={socials} />
        <Footer copyright="© 2026 LinkStartExpress" note={{ label: "All rights reserved" }} />
      </section>
    </>
  );
}
