export default function Logo({ className = '' }) {
  return (
    <span className={`logo ${className}`}>
      <span className="logo__volt">Volt</span>
      <span className="logo__shark">Shark</span>
    </span>
  );
}
