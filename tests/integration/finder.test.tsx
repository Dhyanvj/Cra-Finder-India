// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { choices, defaults, rangeFields } from "@/domain/config";
import { Finder } from "@/components/finder/Finder";
import { CompareProvider } from "@/components/catalog/CompareContext";
import { catalogSchema, settingsSchema } from "@/domain/schemas";
import baseline from "../fixtures/original-cars.json";
import settingsSource from "../fixtures/original-settings.json";

const cars = catalogSchema.parse(baseline);
const settings = settingsSchema.parse(settingsSource);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
function renderFinder(list = cars) {
  return render(
    <CompareProvider>
      <Finder cars={list} settings={settings} />
    </CompareProvider>,
  );
}
const results = () => screen.getByRole("region", { name: "Finder results" });
async function finish(user: ReturnType<typeof userEvent.setup>) {
  for (const name of [
    "Next",
    "Next",
    "Next",
    "Review answers",
    "Find my cars",
  ]) {
    await user.click(screen.getByRole("button", { name }));
  }
}

it("guides all eleven original answers, calculates, retains edits and resets defaults", async () => {
  const user = userEvent.setup();
  renderFinder();
  expect(screen.getByRole("slider", { name: "Your budget" })).toHaveValue("20");
  expect(
    screen.getByRole("radiogroup", { name: "Seats you need" }),
  ).toBeInTheDocument();
  await finish(user);
  expect(
    screen.getByRole("heading", { name: "Your recommendations" }),
  ).toHaveFocus();
  expect(within(results()).getByRole("status")).toHaveTextContent(
    "Overall match: Tata Punch EV.",
  );
  await user.click(
    within(results()).getByRole("button", { name: "Edit answers" }),
  );
  expect(
    screen.getByRole("heading", { name: "Budget & people" }),
  ).toHaveFocus();
  const budget = screen.getByLabelText("Your budget");
  fireEvent.change(budget, { target: { value: "5" } });
  expect(
    within(results()).getByRole("heading", { name: "Answers updated" }),
  ).toBeVisible();
  await finish(user);
  expect(
    within(results()).getByRole("heading", {
      name: "No matches for these answers",
    }),
  ).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Reset answers" }));
  expect(screen.getByLabelText("Your budget")).toHaveValue("20");
  expect(
    within(results()).queryByRole("heading", { name: "Your recommendations" }),
  ).toBeNull();
});

it("selects radio cards with arrows and restores the selected value after traveling back", async () => {
  const user = userEvent.setup();
  renderFinder();
  const seats = within(
    screen.getByRole("radiogroup", { name: "Seats you need" }),
  );
  seats.getByRole("radio", { name: "5 people" }).focus();
  await user.keyboard("{ArrowRight}");
  expect(seats.getByRole("radio", { name: "6 people" })).toBeChecked();
  expect(seats.getByRole("radio", { name: "6 people" })).toHaveFocus();
  await user.click(screen.getByRole("button", { name: "Next" }));
  await user.click(screen.getByRole("button", { name: "Back" }));
  expect(
    within(
      screen.getByRole("radiogroup", { name: "Seats you need" }),
    ).getByRole("radio", { name: "6 people" }),
  ).toBeChecked();
});

it("blocks a tampered out-of-domain slider and gives a visible validation message", async () => {
  const user = userEvent.setup();
  renderFinder();
  const budget = screen.getByLabelText("Your budget") as HTMLInputElement;
  budget.min = "1";
  fireEvent.change(budget, { target: { value: "1" } });
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(
    screen.getByRole("heading", { name: "Budget & people" }),
  ).toBeVisible();
  expect(screen.getByText(/greater than or equal to 5|Choose 5/)).toBeVisible();
  expect(budget).toHaveFocus();
});

it("escapes catalog markup, indicates an unavailable photo, and handles absent sources", async () => {
  const user = userEvent.setup();
  const markup = '<img src=x onerror="alert(1)">';
  renderFinder([
    { ...cars[1], model: markup, priceSource: null, efficiencySource: null },
  ]);
  await finish(user);
  expect(
    within(results()).getAllByRole("heading", { name: markup }),
  ).toHaveLength(2);
  expect(document.querySelector('img[src="x"]')).toBeNull();
  expect(
    within(results()).getByText(`Photo unavailable for ${markup}`),
  ).toBeVisible();
  await user.click(screen.getByText("Sources and assumptions"));
  expect(
    screen.getByText("Price reference unavailable or flagged for review."),
  ).toBeVisible();
});

it("keeps the original source field values and defaults aligned with the prototype", () => {
  const original = new DOMParser().parseFromString(
    readFileSync("sources/car-finder-guide.html", "utf8"),
    "text/html",
  );
  for (const key of Object.keys(choices) as Array<keyof typeof choices>) {
    const select = original.getElementById(key) as HTMLSelectElement;
    expect(Array.from(select.options, (option) => option.value)).toEqual(
      (key === "seats"
        ? choices.seats.filter((value) => value !== 6)
        : choices[key]
      ).map(String),
    );
    expect(select.value).toBe(String(defaults[key]));
  }
  for (const key of Object.keys(rangeFields) as Array<
    keyof typeof rangeFields
  >) {
    const input = original.getElementById(key) as HTMLInputElement;
    const { min, max, step } = rangeFields[key];
    expect([input.min, input.max, input.step, input.value].map(Number)).toEqual(
      [min, max, step, defaults[key]],
    );
  }
});
