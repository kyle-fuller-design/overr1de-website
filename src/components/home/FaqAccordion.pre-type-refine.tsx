import { useId, useState } from 'react';
import type { FaqItem } from '../../data/faqs';

type Props = {
  items: readonly FaqItem[];
};

export default function FaqAccordion({ items }: Props) {
  const baseId = useId();
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className="border-t border-obsidian/12">
      {items.map((item, index) => {
        const panelId = `${baseId}-panel-${item.id}`;
        const buttonId = `${baseId}-button-${item.id}`;
        const isOpen = openId === item.id;

        return (
          <div key={item.id} className="border-b border-obsidian/12">
            <h3 className="m-0">
              <button
                id={buttonId}
                type="button"
                className="flex w-full items-start justify-between gap-6 py-6 text-left transition-colors md:py-7"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenId(isOpen ? null : item.id)}
              >
                <span className="flex min-w-0 items-baseline gap-4 md:gap-5">
                  <span className="shrink-0 font-body text-[0.6875rem] tracking-[0.14em] text-obsidian/35 tabular-nums uppercase">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="font-display text-[1.0625rem] leading-snug tracking-[-0.02em] text-obsidian md:text-[1.25rem] md:leading-[1.25]">
                    {item.question}
                  </span>
                </span>
                <span
                  className={`mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center text-obsidian/55 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isOpen ? 'rotate-45' : ''
                  }`}
                  aria-hidden="true"
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </span>
              </button>
            </h3>

            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className={isOpen ? 'pb-7 md:pb-8' : undefined}
            >
              <div className="max-w-2xl pl-9 md:pl-12">
                <p className="font-body text-[1rem] leading-relaxed text-obsidian/70 md:text-[1.0625rem] md:leading-[1.7]">
                  {item.answer}
                </p>
                <p className="mt-3 font-body text-[0.6875rem] tracking-[0.1em] text-obsidian/35 uppercase">
                  Draft answer — pending review
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
