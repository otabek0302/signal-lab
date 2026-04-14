import { ScenarioForm } from '@/components/scenario-form';
import { RunHistory } from '@/components/run-history';
import { ObsLinks } from '@/components/obs-links';

export default function Home() {
  return (
    <main className="flex-1 container mx-auto max-w-6xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Signal Lab</h1>
        <p className="mt-1 text-muted-foreground">Observability Playground</p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left column — scenario form (takes 2/3 on desktop) */}
        <div className="flex flex-col gap-6 lg:col-span-2">
          <ScenarioForm />
          <RunHistory />
        </div>

        {/* Right column — observability links */}
        <div className="lg:col-span-1">
          <ObsLinks />
        </div>
      </div>
    </main>
  );
}
