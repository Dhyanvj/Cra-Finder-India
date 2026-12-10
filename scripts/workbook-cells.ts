import { posix } from "node:path";
import { strFromU8, unzipSync } from "fflate";
import { Parser } from "saxen";

export function auditCellTypes(bytes: Uint8Array) {
  const archive = unzipSync(bytes, {
    filter: ({ name }) =>
      name === "xl/workbook.xml" ||
      name === "xl/_rels/workbook.xml.rels" ||
      (name.startsWith("xl/worksheets/") && name.endsWith(".xml")),
  });

  function scan(
    name: string,
    onTag: (name: string, attrs: Record<string, string>) => void,
  ) {
    if (!Object.hasOwn(archive, name))
      throw new Error(`Workbook archive is missing ${name}`);
    const parser = new Parser();
    parser.on("openTag", (tag, attrs) =>
      onTag(tag.split(":").at(-1)!, attrs()),
    );
    parser.on("error", (error) => {
      throw error;
    });
    parser.parse(strFromU8(archive[name]));
  }

  const relationships = new Map<string, string>();
  scan("xl/_rels/workbook.xml.rels", (tag, attrs) => {
    if (tag === "Relationship" && attrs.TargetMode !== "External") {
      relationships.set(
        attrs.Id,
        posix.normalize(
          attrs.Target.startsWith("/")
            ? attrs.Target.slice(1)
            : `xl/${attrs.Target}`,
        ),
      );
    }
  });

  const sheets = new Map<string, string>();
  scan("xl/workbook.xml", (tag, attrs) => {
    if (tag === "sheet") {
      const path = relationships.get(attrs["r:id"]);
      if (path) sheets.set(attrs.name, path);
    }
  });

  const errors = new Map<string, string[]>();
  const rawFormulas = new Map<string, string[]>();
  for (const [sheet, path] of sheets) {
    const errorCells: string[] = [];
    const formulaCells: string[] = [];
    let cell = "";
    scan(path, (tag, attrs) => {
      if (tag === "c") {
        cell = attrs.r ?? "";
        if (attrs.t === "e") errorCells.push(cell);
      }
      if (tag === "f" && (sheet !== "Cars" || !/^[M-P]\d+$/.test(cell)))
        formulaCells.push(cell);
    });
    errors.set(sheet, errorCells);
    rawFormulas.set(sheet, formulaCells);
  }
  return { errors, rawFormulas };
}
