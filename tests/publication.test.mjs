import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyPublicSite, verifyReleaseArchive } from '../scripts/verify-public-site.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const distDir = path.join(root, 'dist');

test('public site dist passes strict allowlist & zero-leak audit', async () => {
  const res = await verifyPublicSite(distDir);
  assert.equal(res.ok, true);
  assert.equal(res.version, '1.0.0');
  assert.equal(res.files, 36);
});

test('source tar.gz archive matches SHA-256 and contains only clean public release files', async () => {
  const archive = path.join(root, 'data/higher-edugraph-v1.0.0.tar.gz');
  const expected = (await readFile(`${archive}.sha256`, 'utf8')).trim().split(/\s+/)[0];
  const actual = createHash('sha256').update(await readFile(archive)).digest('hex');
  assert.equal(actual, expected);
  const count = verifyReleaseArchive(archive, '1.0.0');
  assert.ok(count >= 28);
});
