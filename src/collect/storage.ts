// Where raw hours live. FileStorage for local runs; an S3 adapter
// with the same interface comes with the infra step.

import { access, mkdir, writeFile, rename } from "node:fs/promises";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";

export interface Storage {
  /** Saves the raw response body for an hour. Must be idempotent (same hour = overwrite). */
  putRawHour(id: number, body: string): Promise<void>;
  /** True only for an hour that was saved completely. */
  hasRawHour(id: number): Promise<boolean>;
}

/** raw/YYYY/MM/DD/<id>.json.gz, so a day is one prefix (cheap to list and to lifecycle in S3). */
export function rawHourKey(id: number): string {
  const d = new Date(id * 1000);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `raw/${yyyy}/${mm}/${dd}/${id}.json.gz`;
}

export class FileStorage implements Storage {
  private readonly root: string;

  constructor(root: string) {
    this.root = root;
  }

  async putRawHour(id: number, body: string): Promise<void> {
    await this.atomicWrite(join(this.root, rawHourKey(id)), gzipSync(body));
  }

  async hasRawHour(id: number): Promise<boolean> {
    try {
      await access(join(this.root, rawHourKey(id)));
      return true;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return false;
      throw err;
    }
  }

  private async atomicWrite(path: string, data: string | Buffer): Promise<void> {
    await mkdir(dirname(path), { recursive: true });
    const tmp = `${path}.tmp`;
    await writeFile(tmp, data);
    await rename(tmp, path);
  }
}
