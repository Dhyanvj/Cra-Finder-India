import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { importCatalog } from "../../scripts/import-data";
import data from "../../sources/catalog-expansion.v2.json";
import v3 from "../../sources/catalog-corrections.v3.json";

const workbook = "sources/Car_Finder_Website_Data.xlsx";
const overlay = "sources/catalog-legacy-review.v2.json";

it("rejects duplicate additions, insecure sources and missing provenance before atomic replacement", async () => {
  const temp = await mkdtemp(join(tmpdir(), "cfi-v2-"));
  try {
    const output = join(temp, "generated"),
      report = join(temp, "report.json"),
      extras = join(temp, "review.json");
    const record = data.records[0];
    const write = (records: unknown[]) =>
      writeFile(extras, JSON.stringify({ version: 1, records }));
    await write([record]);
    await importCatalog(workbook, output, report, extras, overlay);
    const prior = await readFile(join(output, "cars.json"), "utf8");
    const priorReport = await readFile(report, "utf8");
    await write([record, record]);
    await expect(
      importCatalog(workbook, output, report, extras, overlay),
    ).rejects.toThrow(/duplicate variant/i);
    const { seats, ...provenance } = record.specifications.provenance;
    expect(seats.url).toMatch(/^https:\/\//);
    await write([
      { ...record, specifications: { ...record.specifications, provenance } },
    ]);
    await expect(
      importCatalog(workbook, output, report, extras, overlay),
    ).rejects.toThrow(/attributable evidence/);
    await write([
      {
        ...record,
        specifications: {
          ...record.specifications,
          provenance: {
            ...provenance,
            seats: { ...seats, url: "http://example.com/" },
          },
        },
      },
    ]);
    await expect(
      importCatalog(workbook, output, report, extras, overlay),
    ).rejects.toThrow();
    expect(await readFile(join(output, "cars.json"), "utf8")).toEqual(prior);
    expect(await readFile(report, "utf8")).toEqual(priorReport);
  } finally {
    await rm(temp, { force: true, recursive: true });
  }
});

it("rejects evidence-free corrections and preserves the installed catalogue and audit", async () => {
  const temp = await mkdtemp(join(tmpdir(), "cfi-v3-"));
  try {
    const output = join(temp, "generated");
    const report = join(temp, "report.json");
    const patch = join(temp, "patch.json");
    const [selected] = v3.records;
    await writeFile(
      patch,
      JSON.stringify({ version: 1, records: [selected], archive: [] }),
    );
    const run = () =>
      importCatalog(
        workbook,
        output,
        report,
        undefined,
        undefined,
        undefined,
        patch,
      );
    const result = await run();
    expect(result.currentCatalogue.revisionAudit.modifiedRecords).toBe(1);
    const prior = await readFile(join(output, "cars.json"), "utf8");
    const priorReport = await readFile(report, "utf8");
    await writeFile(
      patch,
      JSON.stringify({
        version: 1,
        records: [{ ...selected, provenance: {} }],
        archive: [],
      }),
    );
    await expect(run()).rejects.toThrow(/needs attributable evidence/);
    expect(await readFile(join(output, "cars.json"), "utf8")).toBe(prior);
    expect(await readFile(report, "utf8")).toBe(priorReport);
  } finally {
    await rm(temp, { force: true, recursive: true });
  }
});
