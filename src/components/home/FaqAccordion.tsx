import { useId, useState } from 'react';
import type { FaqItem } from '../../data/faqs';

type Props = {
  items: readonly FaqItem[];
};

export default function FaqAccordion({ items }: Props) {
  const baseId = useId();
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="faq-accordion border-t border-obsidian/10 lg:border-white/12">
      {items.map((item, index) => {
        const panelId = `${baseId}-panel-${item.id}`;
        const buttonId = `${baseId}-button-${item.id}`;
        const isOpen = openId === item.id;

        return (
          <div key={item.id} className="border-b border-obsidian/10 lg:border-white/12">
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
                  <span className="shrink-0 font-body text-[0.75rem] tracking-[0.12em] text-obsidian/40 tabular-nums uppercase lg:text-white/40">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="font-functional text-[1.0625rem] leading-snug text-obsidian md:text-[1.1875rem] md:leading-[1.35] lg:text-white">
                    {item.question}
                  </span>
                </span>
                <span
                  className={`mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center text-obsidian/45 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:text-white/55 ${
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
              aria-hidden={!isOpen}
              className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
              }`}
            >
              <div className="overflow-hidden">
                <div className={`max-w-2xl pl-9 md:pl-12 ${isOpen ? 'pb-7 md:pb-8' : 'pb-0'}`}>
                  <p className="font-body text-[1rem] leading-[1.65] text-[#2a2c30] md:text-[1.0625rem] md:leading-[1.7] lg:text-white/70">
                    {item.answer}
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
