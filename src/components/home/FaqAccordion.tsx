import { useId, useState } from 'react';
import type { FaqItem } from '../../data/faqs';

type Props = {
  items: readonly FaqItem[];
};

export default function FaqAccordion({ items }: Props) {
  const baseId = useId();
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="faq-accordion">
      {items.map((item, index) => {
        const panelId = `${baseId}-panel-${item.id}`;
        const buttonId = `${baseId}-button-${item.id}`;
        const isOpen = openId === item.id;

        return (
          <div
            key={item.id}
            className={`faq-item${isOpen ? ' is-open' : ''}`}
          >
            <h3 className="m-0">
              <button
                id={buttonId}
                type="button"
                className="faq-trigger"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenId(isOpen ? null : item.id)}
              >
                <span className="faq-trigger__copy">
                  <span className="faq-trigger__index">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="faq-trigger__question">{item.question}</span>
                </span>
                <span className="faq-trigger__icon" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path
                      className="faq-trigger__icon-bar faq-trigger__icon-bar--h"
                      d="M1 7h12"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="square"
                    />
                    <path
                      className="faq-trigger__icon-bar faq-trigger__icon-bar--v"
                      d="M7 1v12"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="square"
                    />
                  </svg>
                </span>
              </button>
            </h3>

            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              aria-hidden={!isOpen}
              className={`faq-panel${isOpen ? ' is-open' : ''}`}
            >
              <div className="faq-panel__clip">
                <div className="faq-panel__inner">
                  <p className="faq-panel__answer">{item.answer}</p>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
