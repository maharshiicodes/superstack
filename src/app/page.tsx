import { Hero } from "@/components/hero/hero";
import { Integrations } from "@/components/integrations";
import { SiteHeader } from "@/components/site-header";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <Integrations />
      </main>
    </>
  );
}
