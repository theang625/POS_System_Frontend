import { StaffShell } from '../../components/ui/StaffShell';

export function AdminReportsPage() {
  return (
    <StaffShell
      title="Orders & Daily Reports"
      subtitle="Admin-Only • Revenue (USD/KHR), Void Orders & Top 5 Drinks"
    >
      <div className="rounded-3xl bg-surface-container-lowest p-8 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] space-y-4">
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-accent-soft text-secondary label-sm uppercase tracking-wider">
          Admin Protected Route
        </span>
        <h2 className="headline-md text-on-surface">
          Daily Revenue &amp; Order History
        </h2>
        <p className="body-md text-on-surface-variant max-w-2xl">
          This route is protected by <span className="mono-sm">allowedRoles=[&apos;admin&apos;]</span>.
          Only authenticated staff with <span className="mono-sm">role === &apos;admin&apos;</span>{' '}
          can access <span className="mono-sm">/admin/reports</span>.
        </p>
      </div>
    </StaffShell>
  );
}
