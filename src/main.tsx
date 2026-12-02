import { StrictMode, Suspense, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { groups } from "./parts";
import "./index.css";

const all = groups.flatMap((group) => group.parts);
const subscribe = (run: () => void) => {
  window.addEventListener("hashchange", run);
  return () => window.removeEventListener("hashchange", run);
};

function App() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash.slice(1));
  const part = all.find((entry) => entry.name === hash) ?? all[0]!;
  const [dark, setDark] = useState(false);
  const Demo = part.Demo;
  return (
    <div className="min-h-screen md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
      <nav aria-label="Parts" className="border-b border-border p-5 md:sticky md:top-0 md:h-screen md:overflow-y-auto md:border-r md:border-b-0">
        <a href="https://neoui.si" className="text-lg font-semibold">neo/ui</a>
        {groups.map((group) => (
          <div key={group.label} className="mt-5">
            <p className="text-xs text-muted-foreground">{group.label}</p>
            <ul className="mt-1">
              {group.parts.map((entry) => (
                <li key={entry.name}>
                  <a
                    href={`#${entry.name}`}
                    aria-current={entry.name === part.name ? "page" : undefined}
                    className="block rounded-md px-2 py-1 hover:bg-muted focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring aria-[current]:bg-muted aria-[current]:font-medium"
                  >
                    {entry.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <main className="min-w-0 p-5 md:p-10">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{part.title}</h1>
          <button
            type="button"
            className="rounded-md border border-border bg-background px-3 py-1.5 text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring"
            onClick={() => {
              document.documentElement.classList.toggle("dark", !dark);
              setDark(!dark);
            }}
          >
            {dark ? "Light theme" : "Dark theme"}
          </button>
        </header>
        <Suspense fallback={<p className="text-muted-foreground">Loading</p>}>
          <Demo key={part.name} />
        </Suspense>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
