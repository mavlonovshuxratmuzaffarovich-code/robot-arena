const DOTS = [[250, 180], [420, 260], [610, 170], [760, 300], [330, 420], [690, 610], [450, 760], [240, 690], [580, 840], [820, 760]];

export default function FieldDiagram({ special = false }) {
  const dots = special ? DOTS.slice(0, 5) : DOTS;
  return (
    <svg className="field" viewBox="-90 -90 1180 1180" role="img" aria-label="Схема поля 1000 × 1000 мм">
      <rect x="-20" y="-20" width="1040" height="1040" rx="18" fill="#c00" />
      <rect width="1000" height="1000" fill="#4f9f0a" />
      {[[44, 44], [956, 44], [44, 956], [956, 956]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="50" fill="#06120a" stroke="#8be04a" strokeWidth="6" />)}
      {[['#ff3d3d', 30], ['#ffcc00', 770]].map(([color, x]) => <rect key={color} x={x} y="400" width="200" height="200" fill="none" stroke={color} strokeWidth="10" strokeDasharray="34 12" />)}
      {dots.map(([x, y]) => <circle key={`r${x}`} cx={x} cy={y} r="20" fill="#ff3d3d" stroke="#fff" strokeWidth="4" />)}
      {dots.map(([x, y]) => <circle key={`y${x}`} cx={1000 - x} cy={1000 - y} r="20" fill="#ffcc00" stroke="#fff" strokeWidth="4" />)}
      {special && <circle cx="500" cy="500" r="24" fill="#17181c" stroke="#fff" strokeWidth="6" />}
      <g fill="#8b949e" fontSize="36" textAnchor="middle">
        <text x="500" y="-44">1000 мм</text>
        <text x="-44" y="500" transform="rotate(-90 -44 500)">1000 мм</text>
        <text x="150" y="1070">Ø100 мм</text>
        <text x="850" y="1070">Ø40 мм</text>
      </g>
    </svg>
  );
}
