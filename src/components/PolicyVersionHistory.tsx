import React, { useState } from 'react';
import { History, ChevronDown, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface PolicyVersionEntry {
  id: string;
  version_number: string;
  effective_date: string;
  is_current: boolean;
  requires_reacknowledgment?: boolean;
  change_summary?: string | null;
}

interface Props {
  versions: PolicyVersionEntry[];
  error: boolean;
  formatDate: (value: string | undefined | null, fallbackKey: string) => string;
}

const PANEL_ID = 'version-history-panel';

const PolicyVersionHistory: React.FC<Props> = ({ versions, error, formatDate }) => {
  const { t, i18n } = useTranslation('privacy');
  const [open, setOpen] = useState(false);

  const summaryFor = (v: PolicyVersionEntry) => {
    const key = `history.summaries.v${v.version_number.replace(/\./g, '_')}`;
    if (i18n.exists(key, { ns: 'privacy' })) return t(key);
    return v.change_summary?.trim() || t('history.noSummary');
  };

  return (
    <section id="version-history" className="border-t p-8 scroll-mt-24">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={PANEL_ID}
        className="group flex w-full items-center justify-between gap-4 rounded-lg text-start focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-700 transition-colors group-hover:bg-blue-100">
            <History className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-2xl font-bold text-gray-900">{t('history.title')}</span>
            <span className="block text-sm text-gray-500">{t('history.toggle')}</span>
          </span>
        </span>
        <ChevronDown
          className={`h-5 w-5 flex-shrink-0 text-gray-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div id={PANEL_ID} className="mt-6">
          {error || versions.length === 0 ? (
            <p className="flex items-center gap-2 rounded-lg bg-gray-50 p-4 text-sm text-gray-600">
              <Info className="h-4 w-4 flex-shrink-0" />
              {t('history.unavailable')}
            </p>
          ) : (
            <>
              <ol className="relative space-y-6 border-s-2 border-gray-200 ps-6">
                {versions.map((v) => (
                  <li key={v.id} className="relative">
                    <span
                      className={`absolute -start-[33px] top-1.5 h-4 w-4 rounded-full border-2 border-white ${
                        v.is_current ? 'bg-blue-600' : 'bg-gray-300'
                      }`}
                    />
                    <div className="rounded-lg border border-gray-200 p-4 transition-shadow hover:shadow-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-gray-900">{t('ui.version', { version: v.version_number })}</h3>
                        {v.is_current && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                            <CheckCircle2 className="h-3 w-3" />
                            {t('history.current')}
                          </span>
                        )}
                        {v.requires_reacknowledgment && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                            <AlertTriangle className="h-3 w-3" />
                            {t('history.reackRequired')}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-gray-500">
                        {t('history.effective', { date: formatDate(v.effective_date, 'meta.effectiveDate') })}
                      </p>
                      <p className="mt-3 text-gray-700">{summaryFor(v)}</p>
                    </div>
                  </li>
                ))}
              </ol>
              {versions.length === 1 && (
                <p className="mt-4 text-sm text-gray-500">{t('history.onlyVersion')}</p>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
};

export default PolicyVersionHistory;
