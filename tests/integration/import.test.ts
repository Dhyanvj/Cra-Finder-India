import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { afterEach, describe, expect, it } from "vitest";
import { importCatalog, parseWorkbook } from "../../scripts/import-data";

const input = "sources/Car_Finder_Website_Data.xlsx";
const originals = {
  [input]: "2425f2b9eb8da6890a3a532ccfd18ad638fac0554fc19f18879c4ff5c19a8e84",
  "sources/car-finder-guide.html":
    "e266865f51ca8d1d8ec79bf35e09a63c3f6932e83afe0d9248367a3143bdb0be",
  "sources/Untitled document.pdf":
    "c45a501ba9b8a7c10a0a0152e08da78f6f6d8f90d730628f6d0e3a56b85bff81",
  "CAR_FINDER_CODEX_SPEC.md":
    "b3e66db702db080e851246daabccbb424ccbca85cdeb18fe783e4833a9c9463d",
};
const worksheet = "xl/worksheets/sheet1.xml";
const temp: string[] = [];

async function tempDirectory() {
  const path = await mkdtemp(join(tmpdir(), "car-finder-test-"));
  temp.push(path);
  return path;
}

async function editWorkbook(edit: (xml: string) => string, member = worksheet) {
  const archive = unzipSync(await readFile(input));
  const before = strFromU8(archive[member]);
  const after = edit(before);
  expect(before).not.toBe(after);
  archive[member] = strToU8(after);
  const root = await tempDirectory();
  const file = join(root, "fixture.xlsx");
  await writeFile(file, zipSync(archive));
  return file;
}

function setCell(xml: string, cell: string, value: string) {
  const pattern = new RegExp(`<c r="${cell}"[^>]*>[\\s\\S]*?<\\/c>`);
  return xml.replace(pattern, `<c r="${cell}" ${value}</c>`);
}

afterEach(async () => {
  await Promise.all(
    temp.splice(0).map((path) => rm(path, { recursive: true, force: true })),
  );
});

describe("workbook import", () => {
  it("imports the baseline deterministically and confirms original hashes", async () => {
    const first = await parseWorkbook(input);
    expect(await parseWorkbook(input)).toEqual(first);
    expect(first.data.metadata).toMatchObject({
      count: 39,
      byFuel: { P: 16, H: 7, E: 16 },
      distinctImageCount: 38,
      missingEfficiencyCount: 5,
      testedCount: 5,
      safetyFlagCount: 5,
    });
    expect(first.report.prototype).toMatchObject({ matched: 39, total: 39 });
    expect(
      first.report.issues.some(({ code }) =>
        ["cache-discrepancy", "content-review"].includes(code),
      ),
    ).toBe(false);
    const xev = first.data.cars.filter(
      ({ model }) => model === "Mahindra XEV 9e",
    );
    expect(xev[0].id).not.toBe(xev[1].id);
    expect(xev[0].imageFilename).toBe(xev[1].imageFilename);
    expect(
      first.data.cars.find(({ model }) => model === "Audi Q3"),
    ).toMatchObject({
      priceSource: null,
      efficiencySource: null,
      officialEfficiency: null,
    });
    expect(
      first.report.rawAudit.find(({ row }) => row === 13)?.priceLink,
    ).toContain("/volvo-cars/");
    expect(first.data.settings).toMatchObject({
      petrolPrice: 102.15,
      homeTariff: 4.2,
      publicTariff: 18,
    });
    for (const [file, digest] of Object.entries(originals)) {
      expect(
        createHash("sha256")
          .update(await readFile(file))
          .digest("hex"),
      ).toBe(digest);
    }
  });

  it("rejects corrupt files and missing sheets without replacing published files", async () => {
    const tempPath = await tempDirectory();
    const output = join(tempPath, "generated");
    const outputReport = join(tempPath, "report.json");
    await importCatalog(input, output, outputReport);
    const before = await readFile(join(output, "cars.json"), "utf8");
    const beforeReport = await readFile(outputReport, "utf8");
    const badPath = join(tempPath, "corrupt.xlsx");
    await writeFile(badPath, "not an xlsx archive");
    await expect(
      importCatalog(badPath, output, outputReport),
    ).rejects.toThrow();
    const missing = await editWorkbook(
      (xml) => xml.replace('name="Glossary"', 'name="Missing"'),
      "xl/workbook.xml",
    );
    await expect(importCatalog(missing, output, outputReport)).rejects.toThrow(
      "Missing workbook sheet",
    );
    expect(await readFile(join(output, "cars.json"), "utf8")).toBe(before);
    expect(await readFile(outputReport, "utf8")).toBe(beforeReport);
  });

  it.each([
    ["D2", 't="n"><v>-9</v>', "Rejected Cars row 2"],
    ["H2", 't="n"><v>5.2</v>', "Rejected Cars row 2"],
    ["C2", 't="inlineStr"><is><t>Diesel</t></is>', "Fuel must be"],
    ["G25", 't="n"><v>0</v>', "Rejected Cars row 25"],
    ["X2", 't="n"><v>-4</v>', "petrolPrice"],
    ["W3", 't="inlineStr"><is><t>Shifted</t></is>', "Cars!W3"],
    ["D2", 't="n"><f>1+1</f><v>2</v>', "formulas outside"],
  ])("rejects invalid workbook cell %s", async (cell, value, message) => {
    const file = await editWorkbook((xml) => setCell(xml, cell, value));
    await expect(parseWorkbook(file)).rejects.toThrow(message);
  });

  it("rejects duplicate normalized variant IDs", async () => {
    const file = await editWorkbook((xml) =>
      setCell(
        setCell(xml, "A3", 't="inlineStr"><is><t>maruti dzire</t></is>'),
        "B3",
        't="inlineStr"><is><t>VXi AMT</t></is>',
      ),
    );
    await expect(parseWorkbook(file)).rejects.toThrow("Duplicate variant");
  });

  it("flags cache errors and recomputes values without trusting cached formulas", async () => {
    const file = await editWorkbook((xml) =>
      setCell(
        setCell(
          setCell(xml, "M2", 't="e"><f>1/0</f><v>#DIV/0!</v>'),
          "O2",
          't="n"><f>1+1</f><v>2</v>',
        ),
        "P2",
        't="n"><f>1+1</f>',
      ),
    );
    const { data, report } = await parseWorkbook(file);
    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "formula-error", field: "M", row: 2 }),
        expect.objectContaining({
          code: "cache-discrepancy",
          field: "O",
          row: 2,
        }),
        expect.objectContaining({ code: "missing-cache", field: "P", row: 2 }),
      ]),
    );
    expect(data.cars[0].baselineCostPerKm).toBeCloseTo(102.15 / 14);
    expect(data.cars[0].baselineExShowroomLakh).toBeCloseTo(9 / 1.17);
  });

  it("nulls unsafe links and traversal filenames and reports source content drift", async () => {
    const file = await editWorkbook((xml) =>
      setCell(
        setCell(xml, "R3", 't="inlineStr"><is><t>javascript:alert(1)</t></is>'),
        "Q3",
        't="inlineStr"><is><t>../secret.jpg</t></is>',
      ),
    );
    const updatedGlossary = await editWorkbook(
      (xml) => xml.replace("Ex-showroom price", "Edited term"),
      "xl/worksheets/sheet5.xml",
    );
    const result = await parseWorkbook(file);
    expect(result.data.cars[1]).toMatchObject({
      priceSource: null,
      imageFilename: null,
    });
    expect(
      result.report.issues.some(({ code }) => code === "unsafe-source"),
    ).toBe(true);
    expect(
      (await parseWorkbook(updatedGlossary)).report.issues.some(
        ({ code }) => code === "content-review",
      ),
    ).toBe(true);
  });

  it("restores the last catalog when the report cannot be installed", async () => {
    const root = await tempDirectory();
    const output = join(root, "generated");
    const report = join(root, "report.json");
    await importCatalog(input, output, report);
    const brokenReport = join(root, "directory");
    await mkdir(brokenReport);
    const before = await readFile(join(output, "cars.json"), "utf8");
    const updated = await editWorkbook((xml) =>
      setCell(xml, "D2", 't="n"><v>10</v>'),
    );
    await expect(
      importCatalog(updated, output, brokenReport),
    ).rejects.toThrow();
    expect(await readFile(join(output, "cars.json"), "utf8")).toBe(before);
  });
});
