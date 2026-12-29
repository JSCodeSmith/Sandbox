import { useState } from "react";
import { Highlight, themes } from "prism-react-renderer";
import "./ArrayPopPage.css";

function CodeBlock({ code, language = "javascript" }) {
  return (
    <div className="code-block">
      <div className="code-block-header"><span>{language}</span></div>
      <Highlight theme={themes.nightOwl} code={code.trim()} language={language}>
        {({ className, style, tokens, getLineProps, getTokenProps }) => (
          <pre className={className} style={{ ...style, background: "transparent", margin: 0, padding: "16px 18px", overflowX: "auto" }}>
            {tokens.map((line, i) => (
              <div key={i} {...getLineProps({ line })}>
                {line.map((token, key) => <span key={key} {...getTokenProps({ token })} />)}
              </div>
            ))}
          </pre>
        )}
      </Highlight>
    </div>
  );
}

export default function StringLengthPage() {
  const [text, setText] = useState("Hola 🚀");
  const utf16Units = [...text].flatMap((ch) =>
    ch.length === 2
      ? [
          { unit: ch[0], code: `0x${ch.charCodeAt(0).toString(16).toUpperCase()}`, kind: "high surrogate" },
          { unit: ch[1], code: `0x${ch.charCodeAt(1).toString(16).toUpperCase()}`, kind: "low surrogate" },
        ]
      : [{ unit: ch, code: `0x${ch.charCodeAt(0).toString(16).toUpperCase()}`, kind: "BMP unit" }]
  );

  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">📏</div>
        <div>
          <span className="push-hero-badge">📄 String</span>
          <h1 className="push-hero-title">String: length</h1>
        </div>
      </div>

      <section className="push-section">
        <h2 className="push-section-title">
          <span className="push-section-emoji">🧪</span>Simulador de unidades UTF-16 vs puntos de código
        </h2>
        <div className="push-section-body">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Escribe texto o pega emojis..."
            style={{ width: "100%", padding: "8px 12px", borderRadius: 8, marginBottom: 12 }}
          />
          <p>
            <code>str.length</code> (UTF-16): <strong>{text.length}</strong> ·{" "}
            <code>[...str].length</code> (code points): <strong>{[...text].length}</strong>
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
            {utf16Units.map((item, idx) => (
              <div key={idx} style={{ padding: "8px 10px", border: "1px solid #3f3f46", borderRadius: 8, fontFamily: "monospace", fontSize: 12 }}>
                <div>idx {idx}: "{item.unit === " " ? "␣" : item.unit}"</div>
                <div>{item.code}</div>
                <div style={{ opacity: 0.7 }}>{item.kind}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 16 }}>
            <CodeBlock code={`const s = ${JSON.stringify(text)};\nconsole.log(s.length); // ${text.length}\nconsole.log([...s].length); // ${[...text].length}`} />
          </div>
        </div>
      </section>
    </article>
  );
}