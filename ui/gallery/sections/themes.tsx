import { themes, type Theme, type ThemeName } from "../../src/index.js";
import { Button } from "../../src/react/button.js";
import { setTheme, useTheme } from "../preferences.js";

const swatches = ["primary", "primary-text", "accent", "accent-foreground"];

function Card({ theme, active }: { theme: Theme; active: boolean }) {
  return (
    <article className="ui-panel g-theme" data-ui-theme={theme.name}>
      <div className="g-theme__head">
        <h2 className="ui-wordmark">{theme.label}</h2>
        <p>{theme.description}</p>
      </div>
      <ul className="g-swatches" aria-label="Colours">
        {swatches.map((name) => (
          <li key={name} style={{ background: `var(--ui-${name})` }} title={`--ui-${name}`} />
        ))}
      </ul>
      <div className="g-theme__foot">
        <code>{theme.name}</code>
        <Button variant={active ? "neutral" : "accent"} aria-pressed={active} aria-label={`Use ${theme.label}`} onClick={() => setTheme(theme.name as ThemeName)}>
          {active ? "In use" : "Use"}
        </Button>
      </div>
    </article>
  );
}

export default function Themes() {
  const current = useTheme();
  return (
    <div className="g-themes">
      {themes.map((theme) => (
        <Card key={theme.name} theme={theme} active={theme.name === current} />
      ))}
    </div>
  );
}
