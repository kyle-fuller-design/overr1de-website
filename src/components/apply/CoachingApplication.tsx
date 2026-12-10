import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { applyConfig } from '../../data/apply/config';
import {
  challengeOptions,
  competitionOptions,
  dateStatusOptions,
  experienceOptions,
  goalOptions,
  investmentOptions,
  motivationOptions,
  readinessOptions,
} from '../../data/apply/questions';
import {
  emptyAnswers,
  type ApplicationAnswers,
  type ApplicationStepId,
  type ChallengeId,
  type MotivationId,
} from '../../data/apply/types';
import {
  getNextStep,
  getPreviousStep,
  getProgressMeta,
  isUnderAgeApplicant,
} from '../../lib/apply/flow';
import {
  submitApplication,
  type SubmissionResponseMode,
} from '../../lib/apply/submitApplication';
import { isStepComplete, validateStep, type FieldErrors } from '../../lib/apply/validation';
import AnswerCard from './AnswerCard';
import ApplyExitDialog from './ApplyExitDialog';
import ApplyNav from './ApplyNav';
import ApplyProgress from './ApplyProgress';
import DetailsFields from './DetailsFields';
import QuestionFrame from './QuestionFrame';
import ConfirmationScreen from './screens/ConfirmationScreen';
import IneligibleScreen from './screens/IneligibleScreen';
import IntroScreen from './screens/IntroScreen';

const AUTO_ADVANCE_MS = 380;

type Direction = 1 | -1;

function stepTitle(step: ApplicationStepId): string {
  switch (step) {
    case 'goal':
      return 'What do you want to achieve?';
    case 'motivation':
      return "What's driving your transformation?";
    case 'eventDate':
      return 'When is your event?';
    case 'photoshootDate':
      return 'Do you have a photoshoot date?';
    case 'competition':
      return 'Are you preparing for a specific competition?';
    case 'experience':
      return 'How experienced are you with training?';
    case 'challenges':
      return "What's currently holding you back?";
    case 'readiness':
      return 'When are you looking to get started?';
    case 'investment':
      return 'Are you ready to invest in your transformation?';
    case 'details':
      return 'Your details.';
    default:
      return '';
  }
}

export default function CoachingApplication() {
  const liveId = useId();
  const [step, setStep] = useState<ApplicationStepId>('intro');
  const [answers, setAnswers] = useState<ApplicationAnswers>(() => emptyAnswers());
  const [errors, setErrors] = useState<FieldErrors>({});
  const [direction, setDirection] = useState<Direction>(1);
  const [animKey, setAnimKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmationMode, setConfirmationMode] = useState<
    SubmissionResponseMode | undefined
  >(undefined);
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [reduceMotion, setReduceMotion] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);

  const advancingRef = useRef(false);
  const autoTimerRef = useRef<number | null>(null);
  const stepRef = useRef(step);
  const contentRef = useRef<HTMLDivElement>(null);
  const pendingHrefRef = useRef<string | null>(null);
  const allowLeaveRef = useRef(false);
  const openExitDialogRef = useRef<(href?: string) => void>(() => {});

  useEffect(() => {
    stepRef.current = step;
  }, [step]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    return () => {
      if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
    };
  }, []);

  const isIntro = step === 'intro';
  const isSession = step !== 'intro';
  const showChrome = step !== 'intro' && step !== 'confirmation' && step !== 'ineligible';
  const progress = getProgressMeta(answers, step);
  const stepReady = isStepComplete(step, answers);

  const closeMobileNav = useCallback(() => {
    document.body.classList.remove('is-nav-open');
    const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
    const panel = document.querySelector<HTMLElement>('[data-mobile-nav]');
    if (toggle) {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
    }
    if (panel) {
      panel.hidden = true;
      panel.classList.add('hidden');
    }
  }, []);

  const centreSessionLogo = useCallback(() => {
    const logo = document.querySelector<HTMLElement>('[data-logo-link]');
    if (!logo) return;

    if (!isSession) {
      logo.style.transform = '';
      return;
    }

    const matrix = new DOMMatrixReadOnly(getComputedStyle(logo).transform);
    const currentX = matrix.m41;
    const rect = logo.getBoundingClientRect();
    const naturalCentre = rect.left + rect.width / 2 - currentX;
    const delta = window.innerWidth / 2 - naturalCentre;

    if (reduceMotion) {
      logo.style.transition = 'none';
    }
    logo.style.transform = `translateX(${delta}px)`;
  }, [isSession, reduceMotion]);

  useEffect(() => {
    document.body.dataset.applyMode = isSession ? 'session' : 'intro';
    const desktopNav = document.querySelector<HTMLElement>('[data-desktop-nav]');
    const menuToggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');

    if (isSession) {
      closeMobileNav();
      desktopNav?.setAttribute('aria-hidden', 'true');
      menuToggle?.setAttribute('aria-hidden', 'true');
      menuToggle?.setAttribute('tabindex', '-1');
    } else {
      desktopNav?.removeAttribute('aria-hidden');
      menuToggle?.removeAttribute('aria-hidden');
      menuToggle?.removeAttribute('tabindex');
    }

    return () => {
      delete document.body.dataset.applyMode;
      desktopNav?.removeAttribute('aria-hidden');
      menuToggle?.removeAttribute('aria-hidden');
      menuToggle?.removeAttribute('tabindex');
      const logo = document.querySelector<HTMLElement>('[data-logo-link]');
      if (logo) logo.style.transform = '';
    };
  }, [isSession, closeMobileNav]);

  useEffect(() => {
    centreSessionLogo();
    window.addEventListener('resize', centreSessionLogo);
    return () => window.removeEventListener('resize', centreSessionLogo);
  }, [centreSessionLogo]);

  const openExitDialog = useCallback((href = applyConfig.homeHref) => {
    if (stepRef.current === 'intro') return;
    if (stepRef.current === 'confirmation' || stepRef.current === 'ineligible') {
      allowLeaveRef.current = true;
      window.location.href = href;
      return;
    }
    pendingHrefRef.current = href;
    setExitOpen(true);
  }, []);

  useEffect(() => {
    openExitDialogRef.current = openExitDialog;
  }, [openExitDialog]);

  useEffect(() => {
    const applicationStarted = () => {
      const current = stepRef.current;
      return current !== 'intro' && current !== 'confirmation' && current !== 'ineligible';
    };

    const isApplyPath = (url: URL) =>
      url.pathname.replace(/\/+$/, '') === '/apply' || url.pathname === '/apply/';

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (allowLeaveRef.current) return;
      if (!applicationStarted()) return;
      event.preventDefault();
      event.returnValue = '';
    };

    const onDocumentClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest('a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.dataset.applyExit === 'ignore') return;

      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
        return;
      }

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;

      if (isApplyPath(url)) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      if (!applicationStarted()) return;

      event.preventDefault();
      event.stopPropagation();
      openExitDialogRef.current(url.href);
    };

    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onDocumentClick, true);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onDocumentClick, true);
    };
  }, []);

  const confirmExit = () => {
    const href = pendingHrefRef.current || applyConfig.homeHref;
    pendingHrefRef.current = null;
    allowLeaveRef.current = true;
    setExitOpen(false);
    window.location.href = href;
  };

  const cancelExit = () => {
    pendingHrefRef.current = null;
    setExitOpen(false);
  };

  const goTo = useCallback((next: ApplicationStepId, dir: Direction) => {
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    advancingRef.current = false;
    setDirection(dir);
    setErrors({});
    setSubmitError(null);
    setStep(next);
    setAnimKey((k) => k + 1);
    requestAnimationFrame(() => {
      contentRef.current?.scrollTo({ top: 0 });
    });
  }, []);

  const patchAnswers = useCallback((patch: Partial<ApplicationAnswers>) => {
    setAnswers((prev) => ({ ...prev, ...patch }));
    setErrors({});
  }, []);

  const continueFrom = useCallback(
    async (fromStep: ApplicationStepId, nextAnswers = answers) => {
      if (advancingRef.current) return;

      const fieldErrors = validateStep(fromStep, nextAnswers);
      if (Object.keys(fieldErrors).length) {
        setErrors(fieldErrors);
        return;
      }

      const next = getNextStep(nextAnswers, fromStep);
      if (!next) return;

      if (next === 'ineligible') {
        goTo('ineligible', 1);
        return;
      }

      if (next === 'confirmation') {
        if (isUnderAgeApplicant(nextAnswers)) {
          goTo('ineligible', 1);
          return;
        }
        advancingRef.current = true;
        setSubmitting(true);
        setSubmitError(null);
        const result = await submitApplication(nextAnswers, { companyWebsite });
        setSubmitting(false);
        advancingRef.current = false;
        if (!result.ok) {
          setSubmitError(result.error);
          return;
        }
        setConfirmationMode(result.mode);
        goTo('confirmation', 1);
        return;
      }

      goTo(next, 1);
    },
    [answers, companyWebsite, goTo],
  );

  const handleBack = () => {
    const prev = getPreviousStep(answers, step);
    if (prev) goTo(prev, -1);
  };

  const handleContinue = () => {
    void continueFrom(step);
  };

  const scheduleAutoAdvance = (fromStep: ApplicationStepId, nextAnswers: ApplicationAnswers) => {
    if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
    advancingRef.current = true;
    const delay = reduceMotion ? 0 : AUTO_ADVANCE_MS;
    autoTimerRef.current = window.setTimeout(() => {
      advancingRef.current = false;
      void continueFrom(fromStep, nextAnswers);
    }, delay);
  };

  const selectSingle = <K extends keyof ApplicationAnswers>(
    key: K,
    value: ApplicationAnswers[K],
    fromStep: ApplicationStepId,
  ) => {
    const next = { ...answers, [key]: value };
    setAnswers(next);
    setErrors({});
    scheduleAutoAdvance(fromStep, next);
  };

  const toggleMulti = (key: 'motivation' | 'challenges', id: MotivationId | ChallengeId) => {
    setAnswers((prev) => {
      const list = prev[key] as string[];
      const exists = list.includes(id);
      const nextList = exists ? list.filter((item) => item !== id) : [...list, id];
      const next: ApplicationAnswers = { ...prev, [key]: nextList };

      if (key === 'motivation') {
        if (!nextList.includes('event')) {
          next.eventDate = null;
        }
        if (!nextList.includes('photoshoot')) {
          next.photoshootDate = null;
        }
        if (!nextList.includes('bodybuilding')) {
          next.competitionPrep = null;
          next.competitionNotes = '';
        }
      }

      return next;
    });
    setErrors({});
  };

  const animClass = reduceMotion
    ? ''
    : direction === 1
      ? 'apply-enter-forward'
      : 'apply-enter-back';

  const primaryError =
    errors[Object.keys(errors)[0] ?? ''] ??
    submitError ??
    undefined;

  const selectDateStatus = (
    field: 'eventDate' | 'photoshootDate',
    fromStep: 'eventDate' | 'photoshootDate',
    status: 'confirmed' | 'unconfirmed',
  ) => {
    const current = answers[field];
    const nextAnswer = {
      status,
      date: status === 'confirmed' ? current?.date : undefined,
    } as const;
    const next = { ...answers, [field]: nextAnswer };
    setAnswers(next);
    setErrors({});

    if (status === 'unconfirmed') {
      scheduleAutoAdvance(fromStep, next);
    }
  };

  const renderStepBody = () => {
    switch (step) {
      case 'intro':
        return <IntroScreen onStart={() => goTo('goal', 1)} />;
      case 'ineligible':
        return <IneligibleScreen />;
      case 'confirmation':
        return <ConfirmationScreen mode={confirmationMode} />;

      case 'goal':
        return (
          <QuestionFrame title={stepTitle(step)} error={primaryError}>
            <div className="flex flex-col gap-2.5" role="radiogroup" aria-label={stepTitle(step)}>
              {goalOptions.map((option) => (
                <AnswerCard
                  key={option.id}
                  label={option.label}
                  selected={answers.goal === option.id}
                  onSelect={() => selectSingle('goal', option.id, 'goal')}
                />
              ))}
            </div>
          </QuestionFrame>
        );

      case 'motivation':
        return (
          <QuestionFrame
            title={stepTitle(step)}
            instruction="Select all that apply."
            error={primaryError}
          >
            <div className="flex flex-col gap-2.5" role="group" aria-label={stepTitle(step)}>
              {motivationOptions.map((option) => (
                <AnswerCard
                  key={option.id}
                  multi
                  label={option.label}
                  selected={answers.motivation.includes(option.id)}
                  onSelect={() => toggleMulti('motivation', option.id)}
                />
              ))}
            </div>
          </QuestionFrame>
        );

      case 'eventDate':
      case 'photoshootDate': {
        const value = step === 'eventDate' ? answers.eventDate : answers.photoshootDate;
        return (
          <QuestionFrame title={stepTitle(step)} error={primaryError}>
            <div className="flex flex-col gap-2.5" role="radiogroup" aria-label={stepTitle(step)}>
              {dateStatusOptions.map((option) => (
                <AnswerCard
                  key={option.id}
                  label={option.label}
                  selected={value?.status === option.id}
                  onSelect={() => selectDateStatus(step, step, option.id)}
                />
              ))}
            </div>
            {value?.status === 'confirmed' ? (
              <div className="mt-5">
                <label
                  htmlFor={`${liveId}-${step}-date`}
                  className="mb-2 block font-body text-[0.75rem] font-medium tracking-[0.06em] text-white/55"
                >
                  Date
                </label>
                <input
                  id={`${liveId}-${step}-date`}
                  type="date"
                  value={value.date ?? ''}
                  onChange={(e) => {
                    const nextAnswer = { status: 'confirmed' as const, date: e.target.value };
                    if (step === 'eventDate') patchAnswers({ eventDate: nextAnswer });
                    else patchAnswers({ photoshootDate: nextAnswer });
                  }}
                  className="w-full max-w-xs rounded-sm border border-white/12 bg-[#141618] px-4 py-3.5 font-body text-[1rem] text-white outline-none focus:border-ice"
                />
              </div>
            ) : null}
          </QuestionFrame>
        );
      }

      case 'competition':
        return (
          <QuestionFrame title={stepTitle(step)} error={primaryError}>
            <div className="flex flex-col gap-2.5" role="radiogroup" aria-label={stepTitle(step)}>
              {competitionOptions.map((option) => (
                <AnswerCard
                  key={option.id}
                  label={option.label}
                  selected={
                    option.id === 'yes'
                      ? answers.competitionPrep === true
                      : answers.competitionPrep === false
                  }
                  onSelect={() => {
                    const next = {
                      ...answers,
                      competitionPrep: option.id === 'yes',
                      competitionNotes:
                        option.id === 'yes' ? answers.competitionNotes : '',
                    };
                    setAnswers(next);
                    setErrors({});
                    if (option.id === 'no') {
                      scheduleAutoAdvance('competition', next);
                    }
                  }}
                />
              ))}
            </div>
            {answers.competitionPrep ? (
              <div className="mt-5">
                <label
                  htmlFor={`${liveId}-competition-notes`}
                  className="mb-2 block font-body text-[0.75rem] font-medium tracking-[0.06em] text-white/55"
                >
                  Competition details (optional)
                </label>
                <input
                  id={`${liveId}-competition-notes`}
                  type="text"
                  value={answers.competitionNotes}
                  onChange={(e) => patchAnswers({ competitionNotes: e.target.value })}
                  placeholder="Name or date if known"
                  className="w-full rounded-sm border border-white/12 bg-[#141618] px-4 py-3.5 font-body text-[1rem] text-white placeholder:text-white/30 outline-none focus:border-ice"
                />
              </div>
            ) : null}
          </QuestionFrame>
        );

      case 'experience':
        return (
          <QuestionFrame title={stepTitle(step)} error={primaryError}>
            <div className="flex flex-col gap-2.5" role="radiogroup" aria-label={stepTitle(step)}>
              {experienceOptions.map((option) => (
                <AnswerCard
                  key={option.id}
                  label={option.label}
                  selected={answers.experience === option.id}
                  onSelect={() => selectSingle('experience', option.id, 'experience')}
                />
              ))}
            </div>
          </QuestionFrame>
        );

      case 'challenges':
        return (
          <QuestionFrame
            title={stepTitle(step)}
            instruction="Select all that apply."
            error={primaryError}
          >
            <div className="flex flex-col gap-2.5" role="group" aria-label={stepTitle(step)}>
              {challengeOptions.map((option) => (
                <AnswerCard
                  key={option.id}
                  multi
                  label={option.label}
                  selected={answers.challenges.includes(option.id)}
                  onSelect={() => toggleMulti('challenges', option.id)}
                />
              ))}
            </div>
          </QuestionFrame>
        );

      case 'readiness':
        return (
          <QuestionFrame title={stepTitle(step)} error={primaryError}>
            <div className="flex flex-col gap-2.5" role="radiogroup" aria-label={stepTitle(step)}>
              {readinessOptions.map((option) => (
                <AnswerCard
                  key={option.id}
                  label={option.label}
                  selected={answers.readiness === option.id}
                  onSelect={() => selectSingle('readiness', option.id, 'readiness')}
                />
              ))}
            </div>
          </QuestionFrame>
        );

      case 'investment':
        return (
          <QuestionFrame
            title={stepTitle(step)}
            support={applyConfig.pricing.supportingCopy}
            error={primaryError}
          >
            <div className="flex flex-col gap-2.5" role="radiogroup" aria-label={stepTitle(step)}>
              {investmentOptions.map((option) => (
                <AnswerCard
                  key={option.id}
                  label={option.label}
                  selected={answers.investment === option.id}
                  onSelect={() => selectSingle('investment', option.id, 'investment')}
                />
              ))}
            </div>
          </QuestionFrame>
        );

      case 'details':
        return (
          <QuestionFrame title={stepTitle(step)} error={primaryError}>
            <DetailsFields
              values={answers.details}
              onChange={(details) => patchAnswers({ details })}
              referral={answers.referral}
              referralFriend={answers.referralFriend}
              referralOther={answers.referralOther}
              onReferralChange={(patch) => patchAnswers(patch)}
              marketingEmailOptIn={answers.marketingEmailOptIn}
              onMarketingEmailOptInChange={(marketingEmailOptIn) =>
                patchAnswers({ marketingEmailOptIn })
              }
              companyWebsite={companyWebsite}
              onCompanyWebsiteChange={setCompanyWebsite}
            />
          </QuestionFrame>
        );

      default:
        return null;
    }
  };

  const showBack = showChrome && step !== 'goal';
  const showContinue =
    showChrome &&
    (step === 'motivation' ||
      step === 'challenges' ||
      step === 'details' ||
      step === 'eventDate' ||
      step === 'photoshootDate' ||
      step === 'competition' ||
      step === 'goal' ||
      step === 'experience' ||
      step === 'readiness' ||
      step === 'investment');

  const isLastQuestionnaireStep = step === 'details';
  const resolvedContinueLabel = isLastQuestionnaireStep
    ? applyConfig.isDevelopmentPreview || !applyConfig.intakeLive
      ? 'Submit test application'
      : 'Submit application'
    : 'Continue';

  return (
    <div className="apply-app flex min-h-[100svh] flex-col bg-obsidian pt-[var(--header-height)] text-white">
      <button
        type="button"
        data-apply-exit
        onClick={() => openExitDialog()}
        tabIndex={isSession ? 0 : -1}
        aria-hidden={!isSession}
        className="fixed right-0 top-0 z-[80] inline-flex h-[var(--header-height)] items-center gap-2 px-[var(--gutter)] font-body text-[0.6875rem] font-semibold tracking-[0.12em] text-white/55 uppercase transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-ice"
        aria-label="Exit application"
      >
        Exit
        <span aria-hidden="true" className="text-[1rem] leading-none font-normal">
          ×
        </span>
      </button>

      <div
        className={`apply-shell mx-auto flex w-full flex-1 flex-col transition-[max-width,padding] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          isIntro
            ? 'max-w-[40rem] px-5 sm:px-6 md:max-w-[var(--container-max)] md:px-[var(--gutter)]'
            : 'max-w-[40rem] px-5 sm:px-6'
        }`}
      >
        {showChrome ? (
          <div className="pb-4 pt-8 sm:pt-10">
            <ApplyProgress ratio={progress.ratio} visible />
          </div>
        ) : isIntro ? null : (
          <div className="h-8 sm:h-10" aria-hidden="true" />
        )}

        <div className="relative flex min-h-0 flex-1 flex-col">
          <div key={animKey} className={`flex min-h-0 flex-1 flex-col ${animClass}`}>
            <div
              ref={contentRef}
              className={`min-h-0 flex-1 overflow-x-clip overflow-y-auto ${
                isIntro ? 'flex flex-col' : 'py-2 sm:py-4'
              }`}
            >
              {renderStepBody()}
            </div>

            {showChrome ? (
              <div className="shrink-0 border-t border-white/10 bg-obsidian pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
                <ApplyNav
                  showBack={showBack}
                  showContinue={Boolean(showContinue)}
                  continueLabel={resolvedContinueLabel}
                  continueDisabled={submitting || !stepReady}
                  submitting={submitting}
                  onBack={handleBack}
                  onContinue={handleContinue}
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <ApplyExitDialog open={exitOpen} onContinue={cancelExit} onExit={confirmExit} />

      <style>{`
        .apply-enter-forward {
          animation: apply-in-right 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .apply-enter-back {
          animation: apply-in-left 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @keyframes apply-in-right {
          from { opacity: 0; transform: translate3d(1.25rem, 0, 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        @keyframes apply-in-left {
          from { opacity: 0; transform: translate3d(-1.25rem, 0, 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .apply-enter-forward,
          .apply-enter-back {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
