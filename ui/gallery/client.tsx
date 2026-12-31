import { hydrateRoot } from "react-dom/client";

import { App, type Path } from "./app.js";

hydrateRoot(document.getElementById("root")!, <App path={document.documentElement.dataset.path as Path} />);
