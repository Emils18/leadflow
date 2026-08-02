import React from 'react';
import { AlertTriangle } from 'lucide-react';

export default function EmailQuotaBanner({ quota, className = '' }) {
  if (!quota || (!quota.capped && !quota.warning)) return null;

  const { sentToday, limit, capped } = quota;

  const theme = capped
    ? 'bg-red-50 border-red-100 text-red-700'
    : 'bg-amber-50 border-amber-100 text-amber-700';

  return (
    <div className={`px-4 py-3 rounded-lg border text-sm flex items-start gap-2.5 ${theme} ${className}`}>
      <AlertTriangle size={16} className="mt-0.5 shrink-0" />

      <span>
        <span className="font-semibold">
          {capped ? 'Daily email limit reached' : 'Approaching daily email limit'}
        </span>{' '}
        — {sentToday}/{limit} emails sent today across the system.{' '}
        {capped
          ? 'Sending is paused until tomorrow.'
          : `Sending will pause automatically at ${limit}.`}
      </span>
    </div>
  );
}
