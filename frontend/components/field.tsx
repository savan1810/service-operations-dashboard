import type { ReactNode } from 'react';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="text-sm font-medium text-slate-700">
      <span>{label}</span>
      {children}
    </label>
  );
}
