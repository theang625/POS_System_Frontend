import { Link } from 'react-router-dom';

export function CustomerDisplayPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-3xl bg-surface-container-lowest p-8 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] text-center space-y-4">
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-accent-soft text-secondary label-sm uppercase tracking-wider">
          Public Counter Screen • No Login
        </span>
        <h1 className="headline-lg text-on-surface">Roast &amp; Till</h1>
        <p className="body-md text-on-surface-variant">
          Public customer display (<span className="mono-sm">GET /customer-display</span>) does not require staff authentication.
        </p>
        <div className="pt-2">
          <Link
            to="/login"
            className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-primary text-on-primary label-md"
          >
            Staff Login →
          </Link>
        </div>
      </div>
    </div>
  );
}
