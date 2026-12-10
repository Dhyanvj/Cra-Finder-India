"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  CarFront,
  Route,
  BatteryCharging,
  SlidersHorizontal,
  ClipboardCheck,
} from "lucide-react";
import type { Photo } from "@/domain/catalogue";
import { rules } from "@/domain/config";
import { choices, defaults, rangeFields, type Answers } from "@/domain/config";
import { validateAnswers, type Car, type Settings } from "@/domain/schemas";
import { recommend, type Recommendation } from "@/domain/recommend";
import { vehiclePrice } from "@/domain/catalogue-filters";
import { lakhPrice } from "@/lib/format";
import { ResultsRegion } from "../results/Results";
import styles from "./finder.module.css";

type RangeKey = keyof typeof rangeFields;
type SelectKey = keyof typeof choices;
type Errors = Partial<Record<keyof Answers, string>>;

const selectLabels: Record<
  SelectKey,
  { label: string; options: readonly string[] }
> = {
  btype: {
    label: "Does this budget mean",
    options: ["Ahmedabad on-road price", "Ex-showroom price"],
  },
  seats: {
    label: "Seats you need",
    options: ["Up to 4 people", "5 people", "6 people", "7 people"],
  },
  traffic: {
    label: "Traffic where you drive",
    options: ["Light", "Moderate", "Heavy, stop and go"],
  },
  trips: {
    label: "Long trips of 300 km or more",
    options: ["Never", "A few times a year", "Monthly or more"],
  },
  years: {
    label: "Years you will keep the car",
    options: ["Under 3", "About 5", "8 or more"],
  },
  home: {
    label: "Can you install a charger where you park?",
    options: ["Yes", "Maybe", "No"],
  },
  pub: {
    label: "Public fast chargers nearby or on your routes",
    options: ["Plenty", "A few", "None"],
  },
  prio: {
    label: "Your top priority",
    options: [
      "Low running cost",
      "Performance",
      "Safety",
      "Comfort and space",
      "Environment",
    ],
  },
};

const rangeLabels = {
  budget: { title: "Your budget", display: lakhPrice },
  km: {
    title: "Kilometres per day",
    display: (value: number) => `${value} km`,
  },
  city: {
    title: "Share of city driving",
    display: (value: number) => `${value}%`,
  },
};

function RangeInput({
  id,
  value,
  onChange,
  error,
  upper,
}: {
  id: RangeKey;
  upper?: number;
  value: number;
  onChange: (value: number) => void;
  error?: string;
}) {
  const { title, display } = rangeLabels[id];
  const { min, max: regularMax, step } = rangeFields[id];
  const max = upper ?? regularMax;
  return (
    <div className={styles.field}>
      <div className={styles.label}>
        <label htmlFor={id}>{title}</label>
        <output htmlFor={id} aria-hidden="true">
          {display(value)}
        </output>
      </div>
      <input
        id={id}
        className={styles.range}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        aria-valuetext={display(value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      <div className={styles.bounds} aria-hidden="true">
        <span>{display(min)}</span>
        <span>{display(max)}</span>
      </div>
      {error && (
        <p id={`${id}-error`} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}

function ChoiceField<K extends SelectKey>({
  id,
  value,
  onChange,
  hint,
  error,
}: {
  id: K;
  value: Answers[K];
  onChange: (value: Answers[K]) => void;
  hint?: string;
  error?: string;
}) {
  const { label, options } = selectLabels[id];
  const values = choices[id] as unknown as readonly Answers[K][];
  const selected = values.indexOf(value);
  function move(event: KeyboardEvent, index: number) {
    const delta =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;
    if (!delta && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? values.length - 1
          : (index + delta + values.length) % values.length;
    onChange(values[next]);
    event.currentTarget.parentElement
      ?.querySelectorAll<HTMLButtonElement>("button")
      [next]?.focus();
  }
  return (
    <div className={styles.field}>
      <p className={styles.label} id={`${id}-label`}>
        {label}
      </p>
      <div
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={styles.options}
        id={id}
      >
        {values.map((item, index) => (
          <button
            key={String(item)}
            type="button"
            role="radio"
            tabIndex={(selected < 0 ? 0 : selected) === index ? 0 : -1}
            aria-checked={item === value}
            onKeyDown={(event) => move(event, index)}
            onClick={() => onChange(item)}
          >
            {options[index]}
          </button>
        ))}
      </div>
      {hint && (
        <p className={styles.note} id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const steps = [
  {
    title: "Budget & people",
    Icon: CarFront,
    hint: "Set a spending limit and how many people need a seat.",
    fields: ["budget", "btype", "seats"],
  },
  {
    title: "Driving habits",
    Icon: Route,
    hint: "Your distance and traffic help estimate real-world energy costs.",
    fields: ["km", "city", "traffic", "trips", "years"],
  },
  {
    title: "Charging access",
    Icon: BatteryCharging,
    hint: "Charging answers help determine which electric cars can enter the comparison.",
    fields: ["home", "pub"],
  },
  {
    title: "Priorities",
    Icon: SlidersHorizontal,
    hint: "Give the most important factor a higher weight.",
    fields: ["prio"],
  },
] as const;

function answerText(key: keyof Answers, answers: Answers) {
  if (key in rangeLabels)
    return rangeLabels[key as RangeKey].display(answers[key] as number);
  const select = key as SelectKey;
  const values = choices[select] as readonly (string | number)[];
  return selectLabels[select].options[values.indexOf(answers[select])];
}
function answerLabel(key: keyof Answers) {
  return key in rangeLabels
    ? rangeLabels[key as RangeKey].title
    : selectLabels[key as SelectKey].label;
}

export function Finder({
  cars,
  settings,
  gallery = [],
}: {
  cars: Car[];
  settings: Settings;
  gallery?: Photo[];
}) {
  const [answers, setAnswers] = useState<Answers>({ ...defaults });
  const [step, setStep] = useState(0);
  const [expandedBudget, setExpandedBudget] = useState(false);
  const extendedMax = Math.max(
    rangeFields.budget.max,
    ...cars
      .filter((car) => car.availabilityStatus !== "unavailable")
      .map((car) => Math.ceil(vehiclePrice(car, settings, answers.btype))),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [result, setResult] = useState<Recommendation | null>(null);
  const [stale, setStale] = useState(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const needFocus = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const review = step === steps.length;

  useEffect(() => {
    if (needFocus.current) {
      stepHeading.current?.focus();
      needFocus.current = false;
    }
  }, [step]);
  useEffect(() => {
    if (result) resultHeading.current?.focus();
  }, [result]);

  function travel(next: number) {
    if (next === step) {
      stepHeading.current?.focus();
      return;
    }
    needFocus.current = true;
    setStep(next);
  }
  function update<K extends keyof Answers>(key: K, value: Answers[K]) {
    if (answers[key] === value) return;
    setAnswers((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
    if (result) {
      setResult(null);
      setStale(true);
    }
  }
  function reset() {
    setAnswers({ ...defaults });
    setExpandedBudget(false);
    setErrors({});
    setResult(null);
    setStale(false);
    travel(0);
  }
  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const checked = validateAnswers(answers);
    if (!checked.success) {
      const problems: Errors = {};
      for (const issue of checked.error.issues)
        problems[issue.path[0] as keyof Answers] = issue.message;
      setErrors(problems);
      const first = Object.keys(problems)[0];
      const at = steps.findIndex(({ fields }) =>
        (fields as readonly string[]).includes(first),
      );
      if (at !== step) travel(Math.max(at, 0));
      else
        form.current
          ?.querySelector<HTMLElement>(
            `#${first} [aria-checked="true"],#${first}`,
          )
          ?.focus();
      return;
    }
    if (!review) {
      travel(step + 1);
      return;
    }
    setResult(recommend(cars, settings, checked.data));
    setStale(false);
  }
  function range(id: RangeKey) {
    return (
      <RangeInput
        id={id}
        upper={
          id === "budget" && expandedBudget
            ? Math.max(answers.budget, extendedMax)
            : undefined
        }
        value={answers[id]}
        error={errors[id]}
        onChange={(value) => update(id, value)}
      />
    );
  }
  function select<K extends SelectKey>(id: K, hint?: string) {
    return (
      <ChoiceField
        id={id}
        value={answers[id]}
        error={errors[id]}
        hint={hint}
        onChange={(value) => update(id, value)}
      />
    );
  }
  const content: ReactNode[] = [
    <>
      {range("budget")}
      {extendedMax > rangeFields.budget.max && (
        <button
          type="button"
          className="button button-outline"
          aria-pressed={expandedBudget}
          onClick={() => {
            setExpandedBudget(!expandedBudget);
            if (expandedBudget && answers.budget > rangeFields.budget.max)
              update("budget", rangeFields.budget.max);
          }}
        >
          Include budgets above ₹1 crore
        </button>
      )}
      {select(
        "btype",
        "Ahmedabad on-road estimates include more than the ex-showroom price.",
      )}
      {select(
        "seats",
        answers.seats >= 6
          ? `The finder requires at least ${answers.seats} seats.`
          : undefined,
      )}
    </>,
    <>
      {range("km")}
      {range("city")}
      {select("traffic")}
      {select("trips")}
      {select(
        "years",
        "The model uses representative durations of 3, 5 and 8 years.",
      )}
    </>,
    <>
      {select(
        "home",
        answers.home === 1
          ? "“Maybe” uses home charging as a conditional estimate."
          : undefined,
      )}
      {select(
        "pub",
        answers.home === 0 && answers.pub === 0
          ? "Electric cars are excluded with no home or public charging."
          : undefined,
      )}
    </>,
    <>
      {select(
        "prio",
        `Your priority gets ${rules.priorityWeight * 100}% of the score. Each other factor gets ${rules.otherWeight * 100}%.`,
      )}
    </>,
  ];
  return (
    <section id="finder" aria-labelledby="wizard-title">
      <h2 className="sr-only" id="wizard-title">
        Find my car questionnaire
      </h2>
      <div className={styles.shell}>
        <nav className={styles.progress} aria-label="Finder progress">
          <p className={styles.stepCount}>
            {review
              ? "Ready to compare"
              : `Step ${step + 1} of ${steps.length}`}
          </p>
          <ol>
            {steps.map(({ title, Icon }, index) => (
              <li key={title}>
                <button
                  className={styles.step}
                  type="button"
                  disabled={index > step}
                  aria-current={step === index ? "step" : undefined}
                  onClick={() => travel(index)}
                >
                  <Icon size={19} aria-hidden="true" />
                  <span>{title}</span>
                </button>
              </li>
            ))}
          </ol>
          <p className={styles.note}>Your answers stay in this tab.</p>
        </nav>
        <form
          ref={form}
          onSubmit={advance}
          aria-labelledby="wizard-title"
          noValidate
          className={styles.panel}
        >
          <h3 ref={stepHeading} tabIndex={-1}>
            {review ? "Review your answers" : steps[step].title}
          </h3>
          <p className={styles.note}>
            {review
              ? "Check your choices before calculating your matches."
              : steps[step].hint}
          </p>
          {review ? (
            <div className={styles.review}>
              {steps.map(({ title, fields }, index) => (
                <section key={title}>
                  <h4>{title}</h4>
                  <dl>
                    {fields.map((field) => (
                      <div key={field}>
                        <dt>{answerLabel(field)}</dt>
                        <dd>{answerText(field, answers)}</dd>
                      </div>
                    ))}
                  </dl>
                  <button
                    type="button"
                    className="button button-outline"
                    onClick={() => travel(index)}
                  >
                    Edit {title.toLowerCase()}
                  </button>
                </section>
              ))}
            </div>
          ) : (
            <div key={step} className={styles.fields}>
              {content[step]}
            </div>
          )}
          <div className={styles.actions}>
            {step > 0 && (
              <button
                className="button button-outline"
                type="button"
                onClick={() => travel(step - 1)}
              >
                Back
              </button>
            )}
            <button className="button button-primary" type="submit">
              {review ? (
                <>
                  <ClipboardCheck size={17} aria-hidden="true" />
                  Find my cars
                </>
              ) : step === steps.length - 1 ? (
                "Review answers"
              ) : (
                "Next"
              )}
            </button>
            <button className={styles.reset} type="button" onClick={reset}>
              Reset answers
            </button>
          </div>
        </form>
      </div>
      <ResultsRegion
        result={result}
        stale={stale}
        onEdit={() => travel(0)}
        settings={settings}
        gallery={gallery}
        headingRef={resultHeading}
      />
    </section>
  );
}
