import type { ReactNode } from "react";

import { CodeCopyButton } from "../../src/react/copy-button.js";

const installCommand = "bun add @abran-labs/ui";
const sample = `import "@abran-labs/ui/styles.css";
import { Button } from "@abran-labs/ui/react/button";

export const Save = () => <Button variant="accent">Save</Button>; // takes the theme's colour on every site, without any setup`;

const token = (name: string, text: string) => <span style={{ color: `var(--shiki-token-${name})` }}>{text}</span>;

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 12, marginBottom: 40 }}>
      <h3 className="ui-label" style={{ margin: 0 }}>{title}</h3>
      {children}
    </section>
  );
}

const models = [
  ["01", "Claude Opus 5.6", "Anthropic", "2026-11-18", "1.2B", "48.1%"],
  ["02", "GPT-6", "OpenAI", "2026-10-02", "640M", "25.7%"],
  ["03", "Gemini 4 Pro", "Google", "2026-12-09", "410M", "16.4%"],
];

function Models({ label }: { label: string }) {
  return (
    <div className="ui-table-scroll" tabIndex={0} role="region" aria-label={label}>
      <table className="ui-table">
        <thead><tr><th>Rank</th><th>Model</th><th>Provider</th><th>Released on</th><th data-align="end">Tokens</th><th data-align="end">Share</th></tr></thead>
        <tbody>
          {models.map(([rank, model, provider, released, tokens, share]) => (
            <tr key={rank}><td>{rank}</td><td>{model}</td><td>{provider}</td><td><code>{released}</code></td><td data-align="end">{tokens}</td><td data-align="end">{share}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Surfaces() {
  return (
    <>
      <Group title="Panel with stats">
        <div className="ui-panel">
          <dl className="ui-stats">
            <div><dt className="ui-label">Tokens</dt><dd>2.5B</dd></div>
            <div><dt className="ui-label">Sessions</dt><dd>1,204</dd></div>
            <div><dt className="ui-label">Requests</dt><dd>48.9K</dd></div>
          </dl>
          <div className="ui-panel__section">Sections are divided by the same 1px line. Nothing is filled, so the stars show through.</div>
        </div>
      </Group>
      <Group title="Linked panels">
        <div className="ui-panel-grid">
          <a className="ui-panel" href="#surfaces">Quickstart</a>
          <a className="ui-panel" href="#surfaces">Themes</a>
          <a className="ui-panel" href="#surfaces">Components</a>
        </div>
      </Group>
      <Group title="Table"><Models label="Models by tokens" /></Group>
      <Group title="Table in a panel">
        <div className="ui-panel"><div className="ui-panel__section">Top models</div><Models label="Top models" /></div>
      </Group>
      <Group title="Code">
        <div className="ui-code" data-kind="terminal">
          <div className="ui-code__head"><span className="ui-code__label">Terminal</span><CodeCopyButton text={installCommand} /></div>
          <pre tabIndex={0}><code>{token("function", "bun")} {token("string", "add @abran-labs/ui")}</code></pre>
        </div>
        <div className="ui-code">
          <div className="ui-code__head"><span className="ui-code__label">save-button.tsx</span><CodeCopyButton text={sample} /></div>
          <pre tabIndex={0}><code>
            {token("keyword", "import")} {token("string", '"@abran-labs/ui/styles.css"')};{"\n"}
            {token("keyword", "import")} {"{ Button }"} {token("keyword", "from")} {token("string", '"@abran-labs/ui/react/button"')};{"\n\n"}
            {token("keyword", "export const")} {token("function", "Save")} = () =&gt; &lt;{token("constant", "Button")} variant={token("string", '"accent"')}&gt;Save&lt;/{token("constant", "Button")}&gt;; {token("comment", "// takes the theme's colour on every site, without any setup")}
          </code></pre>
        </div>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>Inline code: <code className="ui-code-inline">data-ui-theme</code></p>
      </Group>
      <Group title="Side navigation">
        <nav className="ui-sidenav" aria-label="Example docs">
          <div className="ui-sidenav__group">
            <ul><li><a href="#surfaces" aria-current="page">Intro</a></li><li><a href="#surfaces">Install</a></li></ul>
          </div>
          <div className="ui-sidenav__group">
            <span className="ui-sidenav__title">Components</span>
            <ul><li><a href="#surfaces">Button</a></li><li><a href="#surfaces">Menu</a></li></ul>
          </div>
        </nav>
      </Group>
    </>
  );
}
