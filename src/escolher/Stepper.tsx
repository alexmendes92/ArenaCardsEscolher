import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, ClipboardCopy, ListChecks, Package, Send, ShoppingBasket } from 'lucide-react';
import type { Panel, Position } from './journey';
import './journey.css';

type Journey = {
  panel: Panel;
  select: (position: Position) => void;
  message: string;
  summary?: ReactNode;
};

export const JourneyContext = createContext<Journey | null>(null);
export const useJourney = () => useContext(JourneyContext);

const common = [
  { id: 1, title: 'Escolher', icon: ShoppingBasket, hint: 'Monte sua lista' },
  { id: 2, title: 'Revisar', icon: ListChecks, hint: 'Confira as quantidades' },
] as const;
const shop = [
  ...common,
  { id: 3, title: 'Entrega', icon: Package, hint: 'Confira as opções' },
  { id: 4, title: 'Enviar', icon: Send, hint: 'Envie sua lista' },
] as const;
const marketplace = [
  ...common,
  { id: 3, title: 'Copiar', icon: ClipboardCopy, hint: 'Cole no Mercado Livre' },
] as const;

export function JourneyPreview({ onlyCopy }: { onlyCopy: boolean }) {
  return (
    <section className="shell journey-preview" aria-label="Como funciona">
      <h2>Como funciona</h2>
      <ol>
        {(onlyCopy ? marketplace : shop).map(({ id, title, icon: Icon, hint }) => (
          <li key={id}>
            <Icon size={22} aria-hidden="true" />
            <div><strong>{title}</strong><span>{hint}</span></div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Stepper({ position, onlyCopy, onSelect }: {
  position: Position;
  onlyCopy: boolean;
  onSelect: Journey['select'];
}) {
  const steps = onlyCopy ? marketplace : shop;
  return (
    <nav className="journey-bar" aria-label={`Etapas da lista: ${position} de ${steps.length}`}>
      <ol className="shell">
        {steps.map(({ id, title }) => {
          const done = id < position;
          const label = <>
            <span className="journey-number" aria-hidden="true">{done ? <Check size={15} strokeWidth={3} /> : id}</span>
            {title}
          </>;
          return (
            <li key={id} aria-current={id === position ? 'step' : undefined} data-done={done}>
              {done ? (
                <button type="button" onClick={() => onSelect(id)} aria-label={`Voltar para ${title}`}>{label}</button>
              ) : <span>{label}</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function JourneyPage({ title, hint, children, back, next, onBack, onNext, nextForm, companion, stage, copy = false }: {
  title: string;
  hint: string;
  children: ReactNode;
  back: string;
  next: string;
  onBack: () => void;
  onNext: () => void;
  nextForm?: string;
  companion?: ReactNode;
  stage?: 1 | 2;
  copy?: boolean;
}) {
  const journey = useJourney();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [title, stage]);

  return (
    <section className="shell journey-page" data-stage={stage} aria-labelledby="step-heading">
      <header>
        <h1 ref={heading} id="step-heading" tabIndex={-1}>{title}{stage && <small>Etapa {stage} de 2</small>}</h1>
        <p>{hint}</p>
      </header>
      <div className="journey-body">{children}</div>
      {companion}
      {!copy && journey?.summary}
      <div className="journey-actions">
        <button type="button" className="secondary" onClick={onBack}>
          <ArrowLeft size={18} aria-hidden="true" />{back}
        </button>
        <button type={nextForm ? 'submit' : 'button'} form={nextForm} className="primary" onClick={nextForm ? undefined : onNext}>
          {copy && <ClipboardCopy size={18} aria-hidden="true" />}{next}
          {!copy && <ArrowRight size={18} aria-hidden="true" />}
        </button>
      </div>
    </section>
  );
}
