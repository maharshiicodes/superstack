// Placeholder destinations until these pages exist
const LINKS = [
  { label: "Docs", href: "#" },
  { label: "Pricing", href: "#" },
  { label: "Sign in", href: "#" },
];

export function NavLinks() {
  return (
    <nav aria-label="Main" className="relative -mr-2 flex sm:-mr-3">
      {LINKS.map(({ label, href }) => (
        <a
          key={label}
          href={href}
          className="relative rounded-lg px-2 py-2 text-[15px] font-medium whitespace-nowrap sm:px-3"
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
