const PATTERNS = [
  { name: "Dot", hold: "Any angle", yellow: [4] },
  { name: "L", hold: "Back-left", yellow: [1, 3, 4] },
  { name: "Line", hold: "Horizontal", yellow: [3, 4, 5] },
] as const;

export function YellowCrossPatterns() {
  return (
    <div className="yellow-cross-patterns" aria-label="Yellow-cross patterns seen from above">
      {PATTERNS.map((pattern) => (
        <figure className="yellow-cross-pattern" key={pattern.name}>
          <div className="yellow-cross-grid" aria-hidden="true">
            {Array.from({ length: 9 }, (_, index) => (
              <span
                className={pattern.yellow.some((yellow) => yellow === index) ? "is-yellow" : ""}
                key={index}
              />
            ))}
          </div>
          <figcaption><strong>{pattern.name}</strong><span>{pattern.hold}</span></figcaption>
        </figure>
      ))}
    </div>
  );
}
