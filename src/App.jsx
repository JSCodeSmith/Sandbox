import { Fragment, useEffect, useMemo, useState } from "react";
import { knowledge } from "./data/data";
import { contentPages } from "./content";
import "./App.css";

function resolvePath(nodes, ids) {
  const result = [];
  let level = nodes;
  for (const id of ids) {
    const found = level.find((n) => n.id === id);
    if (!found) return result;
    result.push(found);
    level = found.children ?? [];
  }
  return result;
}

export default function App() {
  const [pathIds, setPathIds] = useState([]);
  const [query, setQuery] = useState("");

  const path = useMemo(() => resolvePath(knowledge, pathIds), [pathIds]);
  const current = path.length ? path[path.length - 1] : null;
  const isLeaf = current ? !(current.children && current.children.length) : false;
  const items = current && !isLeaf ? current.children : current ? [] : knowledge;

  // ⬇️ IMPORTANTE: esta línea va DESPUÉS de declarar `current`
  const ContentComponent = current ? contentPages[current.id] : null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        (i.description ?? "").toLowerCase().includes(q)
    );
  }, [items, query]);

  const goInto = (id) => {
    setPathIds((prev) => [...prev, id]);
    setQuery("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goToLevel = (index) => {
    setPathIds((prev) => prev.slice(0, index));
    setQuery("");
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setPathIds((p) => p.slice(0, -1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="app">
      {/* HEADER */}
      <header className="header">
        <button className="logo" onClick={() => goToLevel(0)} title="Ir al inicio">
          🧠
        </button>
        <div>
          <h1>Centro de Conocimiento</h1>
          <p>Explora, aprende y organiza todo en un solo lugar.</p>
        </div>
      </header>

      {/* BREADCRUMBS */}
      <nav className="breadcrumbs">
        <button onClick={() => goToLevel(0)} className={path.length === 0 ? "current" : ""}>
          🏠 Inicio
        </button>
        {path.map((node, i) => (
          <Fragment key={node.id}>
            <span className="sep">/</span>
            <button
              onClick={() => goToLevel(i + 1)}
              className={i === path.length - 1 ? "current" : ""}
            >
              {node.emoji} {node.title}
            </button>
          </Fragment>
        ))}
      </nav>

      {/* CONTENIDO */}
      {isLeaf ? (
        ContentComponent ? (
          <ContentComponent />
        ) : (
          <article className="page">
            <div className="page-emoji">{current.emoji}</div>
            <h2 className="page-title">{current.title}</h2>
            <p className="page-desc">{current.description}</p>
            <hr />
            <div className="placeholder">
              <p>📝 Contenido en construcción</p>
              <span>
                Aquí irá el material de <strong>{current.title}</strong>.
              </span>
            </div>
          </article>
        )
      ) : (
        <>
          {current && (
            <div className="section-head">
              <h2>
                {current.emoji} {current.title}
              </h2>
              <p>{current.description}</p>
            </div>
          )}

          <div className="search">
            <span>🔍</span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar en esta sección…"
            />
          </div>

          {filtered.length === 0 ? (
            <div className="empty">Sin resultados para “{query}”.</div>
          ) : (
            <div className="grid">
              {filtered.map((node) => {
                const count = node.children?.length ?? 0;
                return (
                  <button key={node.id} className="card" onClick={() => goInto(node.id)}>
                    <span className="card-emoji">{node.emoji}</span>
                    <div className="card-body">
                      <span className="card-title">{node.title}</span>
                      <span className="card-desc">{node.description}</span>
                      <span className="card-meta">
                        {count > 0 ? `${count} sección${count === 1 ? "" : "es"}` : "Página"}
                      </span>
                    </div>
                    <span className="card-arrow">›</span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      <footer className="hint">
        Presiona <kbd>Esc</kbd> para volver atrás.
      </footer>
    </div>
  );
}