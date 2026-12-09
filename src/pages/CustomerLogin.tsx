import { useState, type FormEvent } from 'react';
import { CustomerLayout } from '../components/CustomerLayout';
import { Button, Icon, buttonClasses } from '../components/ui';
import { pendingApproval } from '../lib/data';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';

export default function CustomerLogin() {
  const { state, login } = useStore();
  const [plate, setPlate] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const demoPlates = state.jobs
    .filter((job) => pendingApproval(job))
    .slice(0, 2)
    .map((job) => job.plate);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const ok = await login(plate);
    setBusy(false);
    if (!ok) {
      setError(true);
      return;
    }
    setError(false);
    navigate('/job');
  };

  return (
    <CustomerLayout showHeader={false} showNav={false}>
      <div className="flex flex-1 flex-col px-4 pb-4">
        <header className="flex flex-col items-center gap-2 pt-2 text-center">
          <div className="flex w-full justify-center rounded border border-outline-variant bg-surface-container-lowest px-4 py-3">
            <img src="/a1-logo.png" alt="A1 Car Service" className="h-12 w-auto object-contain" />
          </div>
          <p className="text-label-sm text-on-surface-variant">
            Pretoria North · Live Repair Tracker
          </p>
        </header>

        <main className="flex flex-1 flex-col justify-center gap-4 py-6">
          <section className="flex flex-col gap-4 rounded border border-outline-variant bg-surface-container-lowest p-4">
            <div className="flex flex-col gap-1">
              <h1 className="text-balance font-headline text-headline-lg-mobile text-on-surface">
                Track your car&rsquo;s service
              </h1>
              <p className="text-pretty text-body-md text-on-surface-variant">
                Enter your vehicle registration plate to see live progress, photos, and parts
                waiting for your go-ahead.
              </p>
            </div>

            <form className="flex flex-col gap-3" onSubmit={submit} noValidate>
              <label className="flex flex-col gap-1" htmlFor="plate">
                <span className="text-label-lg text-on-surface">Plate number</span>
                <input
                  id="plate"
                  name="plate"
                  type="text"
                  value={plate}
                  onChange={(event) => {
                    setPlate(event.target.value);
                    setError(false);
                  }}
                  placeholder="Plate number"
                  autoComplete="off"
                  aria-invalid={error}
                  aria-describedby={error ? 'plate-error' : 'plate-hint'}
                  className={
                    error
                      ? 'min-h-[48px] w-full rounded border-2 border-status-overdue bg-surface-container-lowest px-3 font-mono text-mono-md uppercase text-on-surface placeholder:normal-case placeholder:text-outline focus:border-status-overdue focus:ring-0'
                      : 'min-h-[48px] w-full rounded border border-outline bg-surface-container-lowest px-3 font-mono text-mono-md uppercase text-on-surface placeholder:normal-case placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary'
                  }
                />
                <span id="plate-hint" className="text-body-md text-on-surface-variant">
                  Example: ABC 123 GP
                </span>
              </label>

              {error && (
                <div
                  id="plate-error"
                  role="alert"
                  className="flex items-start gap-2 rounded border border-status-overdue bg-status-overdue-container p-3"
                >
                  <Icon name="error" className="shrink-0 text-[22px] text-on-overdue-container" />
                  <div className="flex flex-col gap-1">
                    <p className="text-label-lg text-on-overdue-container">
                      We can&rsquo;t find that plate. Please call us on 012 383 2158
                    </p>
                    <a
                      href="tel:0123832158"
                      className="inline-flex items-center gap-1 text-label-lg text-on-overdue-container underline"
                    >
                      <Icon name="call" className="text-[18px]" />
                      <span>Tap to call A1</span>
                    </a>
                  </div>
                </div>
              )}

              <Button type="submit" className="w-full" disabled={busy}>
                <span>{busy ? 'Looking up your car…' : 'Track my car'}</span>
                <Icon name="arrow_forward" className="text-[20px]" />
              </Button>
            </form>
          </section>

          {demoPlates.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="text-body-md text-on-surface-variant">Try a plate:</span>
              {demoPlates.map((demo) => (
                <button
                  key={demo}
                  type="button"
                  onClick={() => setPlate(demo)}
                  className="rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 font-mono text-mono-sm text-on-surface hover:border-primary"
                >
                  {demo}
                </button>
              ))}
            </div>
          )}

          {state.error && (
            <p role="alert" className="rounded border border-status-overdue bg-status-overdue-container p-3 text-body-md text-on-overdue-container">
              {state.error}
            </p>
          )}
        </main>

        <footer className="flex flex-col items-center gap-2 pb-1 text-center">
          <a href="tel:0123832158" className={buttonClasses('secondary', 'w-auto px-4')}>
            <Icon name="call" className="text-[20px] text-primary" />
            <span>Need help? Call 012 383 2158</span>
          </a>
          <a href="#/staff" className="text-label-sm text-on-surface-variant underline">
            Workshop staff portal
          </a>
        </footer>
      </div>
    </CustomerLayout>
  );
}
