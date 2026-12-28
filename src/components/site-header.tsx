import { LogoMark } from "./logo";
import { NavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-20">
      <div className="mx-auto flex h-18 max-w-[1200px] items-center justify-between px-5 sm:px-10">
        <a href="#" className="press flex items-center gap-2 text-lg font-semibold tracking-[-0.02em]">
          <LogoMark className="size-5 shrink-0" />
          Superstack
        </a>
        <NavLinks />
      </div>
    </header>
  );
}
