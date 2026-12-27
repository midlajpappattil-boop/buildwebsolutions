import { expect, test } from "bun:test";

import { PROJECT_STAGES, stageName, stageProgress } from "./stages";

test("a project has fifteen steps, ending in maintenance", () => {
  expect(PROJECT_STAGES.length).toBe(15);
  expect(stageName(15)).toBe("Maintenance");
  expect(stageName(1)).toBe("New enquiry");
});

test("progress follows the saved step", () => {
  expect(stageProgress(15)).toBe(1);
  expect(stageProgress(9)).toBeCloseTo(0.6);
});
