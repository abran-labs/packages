import { IconAdjustmentsHorizontal, IconDownload, IconPlus, IconSearch, IconTrash, IconX } from "@tabler/icons-react";
import { useState, type AnchorHTMLAttributes, type CSSProperties, type ReactNode } from "react";

import { Button, type ButtonSize, type ButtonVariant } from "../../src/react/button.js";
import { CopyButton } from "../../src/react/copy-button.js";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter, DialogTrigger } from "../../src/react/dialog.js";
import { Field, Input, Textarea } from "../../src/react/field.js";
import { IconButton, type IconButtonVariant } from "../../src/react/icon-button.js";
import {
  Menu, MenuCheckboxItem, MenuContent, MenuItem, MenuLabel, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuSub, MenuSubContent, MenuSubTrigger, MenuTrigger,
} from "../../src/react/menu.js";
import { Switch } from "../../src/react/switch.js";
import { Keys, Tooltip, TooltipProvider } from "../../src/react/tooltip.js";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 };
const stack: CSSProperties = { display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12 };

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section style={{ ...stack, marginBottom: 40 }}>
      <h3 className="ui-label" style={{ margin: 0 }}>{title}</h3>
      {children}
    </section>
  );
}

const variants: ButtonVariant[] = ["neutral", "accent", "contrast", "danger", "warning", "outline", "ghost", "ghost-muted", "ghost-faint", "ghost-danger", "loading"];
const sizes: ButtonSize[] = ["small", "normal", "large"];
const iconVariants: IconButtonVariant[] = ["neutral", "accent", "contrast", "outline", "ghost", "ghost-muted"];
const title = (name: string) => name[0]!.toUpperCase() + name.slice(1).replace("-", " ");

/** Stands in for a router's link. */
const RouterLink = ({ to, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) => <a href={to} data-router-link="" {...props} />;

function Buttons() {
  return (
    <>
      <Group title="Buttons">
        {sizes.map((size) => (
          <div key={size} style={row}>
            {variants.map((variant) => <Button key={variant} variant={variant} size={size}>{title(variant)}</Button>)}
          </div>
        ))}
      </Group>
      <Group title="Disabled">
        <div style={row}>{variants.map((variant) => <Button key={variant} variant={variant} disabled>{title(variant)}</Button>)}</div>
      </Group>
      <Group title="With icons, and as links">
        <div style={row}>
          <Button variant="accent" size="large"><IconDownload aria-hidden="true" />Download</Button>
          <Button><IconPlus aria-hidden="true" />New project</Button>
          <Button variant="danger"><IconTrash aria-hidden="true" />Delete</Button>
          <Button as="a" href="#controls" variant="outline">Link</Button>
          <Button as={RouterLink} to="#controls" variant="ghost">Router link</Button>
          <Button as="a" href="#controls" disabled>Disabled link</Button>
        </div>
      </Group>
      <Group title="Icon buttons">
        {sizes.map((size) => (
          <div key={size} style={row}>
            {iconVariants.map((variant) => (
              <IconButton key={variant} variant={variant} size={size} aria-label={`Filter, ${variant}`}><IconAdjustmentsHorizontal aria-hidden="true" /></IconButton>
            ))}
            {iconVariants.map((variant) => (
              <IconButton key={variant} variant={variant} size={size} aria-label={`Filter, ${variant}, disabled`} disabled><IconAdjustmentsHorizontal aria-hidden="true" /></IconButton>
            ))}
          </div>
        ))}
        <div style={row}>
          <CopyButton text="bun add @abran-labs/ui" aria-label="Copy the install command" />
          <CopyButton text="bun add @abran-labs/ui" aria-label="Copy the install command" variant="neutral" size="large" />
        </div>
      </Group>
    </>
  );
}

function Tooltips() {
  return (
    <Group title="Tooltips and key caps">
      <div style={row}>
        <Tooltip content="Above"><Button>Hover me</Button></Tooltip>
        <Tooltip content="Below" side="bottom"><Button>Below</Button></Tooltip>
        <Tooltip content="Search" keys={["Ctrl", "K"]}><IconButton aria-label="Search"><IconSearch aria-hidden="true" /></IconButton></Tooltip>
        <Tooltip content="A longer tooltip wraps once it is wider than 320 pixels, and never leaves the edge of the window on a phone."><Button variant="outline">Long text</Button></Tooltip>
        <Keys keys={["Ctrl", "K"]} />
        <Keys keys={["⌘", "K"]} variant="outline" />
        <Keys keys={["Esc"]} variant="ghost" />
      </div>
      <div style={row}>
        <span className="ui-tooltip">Always shown</span>
        <span className="ui-tooltip">Search <Keys keys={["Ctrl", "K"]} /></span>
      </div>
    </Group>
  );
}

function Menus() {
  const [toolbar, setToolbar] = useState(true);
  const [streamer, setStreamer] = useState(false);
  const [sort, setSort] = useState("name");
  return (
    <Group title="Menus">
      <div style={row}>
        <Menu>
          <MenuTrigger asChild><Button>Open menu</Button></MenuTrigger>
          <MenuContent>
            <MenuItem shortcut="Ctrl N">New file</MenuItem>
            <MenuItem asChild><a href="#surfaces">A real link</a></MenuItem>
            <MenuItem disabled>Disabled</MenuItem>
            <MenuSub>
              <MenuSubTrigger>Share</MenuSubTrigger>
              <MenuSubContent><MenuItem>Copy link</MenuItem><MenuItem>Send by email</MenuItem></MenuSubContent>
            </MenuSub>
            <MenuSub>
              <MenuSubTrigger>Export</MenuSubTrigger>
              <MenuSubContent><MenuItem>PNG</MenuItem><MenuItem>SVG</MenuItem></MenuSubContent>
            </MenuSub>
            <MenuSeparator />
            <MenuCheckboxItem checked={toolbar} onCheckedChange={setToolbar}>Show toolbar</MenuCheckboxItem>
            <MenuCheckboxItem checked={streamer} onCheckedChange={setStreamer} indicator="switch">Streamer mode</MenuCheckboxItem>
            <MenuSeparator />
            <MenuLabel>Sort by</MenuLabel>
            <MenuRadioGroup value={sort} onValueChange={setSort}>
              <MenuRadioItem value="name">Name</MenuRadioItem>
              <MenuRadioItem value="date">Date</MenuRadioItem>
            </MenuRadioGroup>
            <MenuSeparator />
            <MenuItem variant="danger">Delete</MenuItem>
          </MenuContent>
        </Menu>
        <Menu>
          <Tooltip content="More actions"><MenuTrigger asChild><IconButton aria-label="More actions" variant="ghost"><IconAdjustmentsHorizontal aria-hidden="true" /></IconButton></MenuTrigger></Tooltip>
          <MenuContent><MenuItem>Rename</MenuItem><MenuItem>Duplicate</MenuItem></MenuContent>
        </Menu>
      </div>
    </Group>
  );
}

function Fields() {
  return (
    <Group title="Fields">
      <div style={{ ...stack, gap: 20, maxWidth: 360 }}>
        <Field label="Project name" hint="Shown at the top of the page."><Input placeholder="My project" /></Field>
        <Field label="Email" error="Enter a valid email address."><Input type="email" defaultValue="abran@" /></Field>
        <Field label="Disabled"><Input disabled defaultValue="Can't change this" /></Field>
        <Field label="Search">
          <Input type="search" placeholder="Search the docs" icon={<IconSearch aria-hidden="true" />} trailing={<IconButton size="small" variant="ghost-muted" aria-label="Clear"><IconX aria-hidden="true" /></IconButton>} />
        </Field>
        <Input size="small" placeholder="Small" aria-label="Small" />
        <Input size="large" placeholder="Large" aria-label="Large" />
        <Field label="Message"><Textarea placeholder="Say something" /></Field>
      </div>
    </Group>
  );
}

function Switches() {
  return (
    <Group title="Switches">
      <div style={row}>
        <Switch>Off</Switch>
        <Switch defaultChecked>On</Switch>
        <Switch disabled>Disabled</Switch>
        <Switch disabled defaultChecked>Disabled, on</Switch>
        <Switch aria-label="Without a label" />
      </div>
    </Group>
  );
}

function Dialogs() {
  const [open, setOpen] = useState(false);
  return (
    <Group title="Dialogs">
      <div style={row}>
        <Dialog>
          <DialogTrigger asChild><Button>Rename</Button></DialogTrigger>
          <DialogContent title="Rename project" description="The link to the project stays the same.">
            <form onSubmit={(event) => event.preventDefault()}>
              <DialogBody><Field label="Name"><Input defaultValue="blood-studio" /></Field></DialogBody>
              <DialogFooter>
                <DialogClose asChild><Button>Cancel</Button></DialogClose>
                <DialogClose asChild><Button variant="accent">Save</Button></DialogClose>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        <Button variant="danger" onClick={() => setOpen(true)}>Delete project</Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent title="Delete this project?" description="You can't undo this.">
            <DialogFooter>
              <DialogClose asChild><Button>Cancel</Button></DialogClose>
              <DialogClose asChild><Button variant="danger">Delete</Button></DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        {(["large", "x-large"] as const).map((size) => (
          <Dialog key={size}>
            <DialogTrigger asChild><Button variant="outline">{title(size)}</Button></DialogTrigger>
            <DialogContent size={size} title={title(size)}>
              <DialogBody tabIndex={0}>{Array.from({ length: 30 }, (_, index) => <p key={index}>Long content scrolls inside the dialog, and the title stays in place.</p>)}</DialogBody>
            </DialogContent>
          </Dialog>
        ))}
      </div>
    </Group>
  );
}

export default function Controls() {
  return (
    <TooltipProvider>
      <Buttons />
      <Tooltips />
      <Menus />
      <Fields />
      <Switches />
      <Dialogs />
    </TooltipProvider>
  );
}
