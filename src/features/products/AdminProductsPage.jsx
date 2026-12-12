import { StaffShell } from '../../components/ui/StaffShell';

export function AdminProductsPage() {
  return (
    <StaffShell
      title="Products & Stock Manager"
      subtitle="Admin-Only • Menu CRUD, Categories & Low-Stock Alerts"
    >
      <div className="rounded-3xl bg-surface-container-lowest p-8 shadow-[0_8px_24px_-4px_rgba(35,26,22,0.06)] space-y-4">
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-accent-soft text-secondary label-sm uppercase tracking-wider">
          Admin Protected Route
        </span>
        <h2 className="headline-md text-on-surface">
          Menu &amp; Inventory Management
        </h2>
        <p className="body-md text-on-surface-variant max-w-2xl">
          This route is protected by <span className="mono-sm">allowedRoles=[&apos;admin&apos;]</span>.
          Only authenticated staff with <span className="mono-sm">role === &apos;admin&apos;</span>{' '}
          can access <span className="mono-sm">/admin/products</span>.
        </p>
      </div>
    </StaffShell>
  );
}
