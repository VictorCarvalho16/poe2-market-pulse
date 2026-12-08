import { test } from "node:test";
import assert from "node:assert/strict";

import { toHourId } from "../../src/shared/time.ts";

test("toHourId truncates to the hour", () => {
  assert.equal(toHourId(1795773600 + 1799), 1795773600);
});
