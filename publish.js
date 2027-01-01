// SPDX-License-Identifier: Apache-2.0
// Copyright (C) Jarkko Sakkinen 2026

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { hash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const repo = 'landstrip/landstrip.github.io';
const { GH = 'gh', VERSION: version, ASSETS: assets } = process.env;
assert(/^\d+\.\d+\.\d+$/.test(version), 'Set VERSION=X.Y.Z');
const name = `site-${version}.tar.gz`;
const ref = `refs/tags/${version}`;

function runBytes(command, args, input) {
  return execFileSync(command, args, {
    input, stdio: ['pipe', 'pipe', 'inherit'], maxBuffer: 32 * 1024 * 1024,
  });
}

function run(command, args, input) {
  return runBytes(command, args, input).toString().trimEnd();
}

function api(path, ...args) {
  return JSON.parse(run(GH, ['api', `repos/${repo}/${path}`, ...args]));
}

function checkArchive(bytes) {
  run('gzip', ['-t'], bytes);
  const names = run('tar', ['-tzf', '-'], bytes).split('\n');
  const entries = run('tar', ['-tvzf', '-'], bytes).split('\n');
  assert.equal(entries.length, names.length);
  assert.equal(new Set(names).size, names.length, 'Duplicate site archive entry');
  for (const [i, path] of names.entries()) {
    const type = path.endsWith('/') ? 'd' : '-';
    const safe = /^\.\/(?:[\w-][\w.-]*\/)*(?:[\w-][\w.-]*)?$/.test(path);
    assert(safe && entries[i][0] === type, `Unsafe site archive entry: ${path}`);
  }
  for (const file of ['index.html', 'landstrip.1.html', 'landstrip-shield.png']) {
    assert(names.includes(`./${file}`), `Missing ${file} in ${name}`);
  }
  const index = runBytes('tar', ['-xOzf', '-', './index.html'], bytes);
  assert(index.includes(`href="https://github.com/landstrip/landstrip/releases/tag/${version}"`),
    `Wrong release link in ${name}`);
  return {
    '/': index,
    '/landstrip.1.html': runBytes('tar', ['-xOzf', '-', './landstrip.1.html'], bytes),
  };
}

function checkMessage(message, commit, digest) {
  const lines = message.split('\n');
  assert.deepEqual(lines.filter(line => line.startsWith('landstrip.github.io:')),
    [`landstrip.github.io: ${commit}`], 'Wrong site commit in tag');
  assert.deepEqual(lines.filter(line => line.endsWith(`  ${name}`)),
    [`${digest}  ${name}`], 'Wrong site archive checksum in tag');
}

function verifiedTag(commit, localTag) {
  assert.match(commit, /^[a-f0-9]{40}$/);
  const { object } = api(`git/ref/tags/${version}`);
  assert.equal(object.type, 'tag');
  assert.match(object.sha, /^[a-f0-9]{40}$/);
  if (localTag !== undefined) assert.equal(object.sha, localTag, 'Remote tag differs from local tag');
  const tag = api(`git/tags/${object.sha}`);
  assert.equal(tag.verification.verified, true, 'GitHub did not verify the tag');
  assert.equal(tag.tag, version);
  assert.equal(tag.object.type, 'commit');
  assert.equal(tag.object.sha, commit, 'Wrong tagged commit');
  return tag.message;
}

function release() {
  // The releases/tags endpoint omits drafts. An API error is not an absent release.
  const pages = api('releases?per_page=100', '--paginate', '--slurp');
  assert(pages.length && pages.every(Array.isArray), 'Invalid release listing');
  const matches = pages.flat().filter(item => item.tag_name === version);
  assert(matches.length <= 1, `Multiple releases for ${version}`);
  const [item] = matches;
  if (!item) return;
  assert.equal(item.prerelease, false);
  assert.equal(typeof item.draft, 'boolean');
  if (item.draft && item.assets.length === 0) return { draft: true };
  assert.deepEqual(item.assets.map(asset => asset.name), [name], 'Unexpected release assets');
  const [asset] = item.assets;
  assert.equal(asset.state, 'uploaded');
  assert(Number.isSafeInteger(asset.id) && asset.id > 0);
  const bytes = execFileSync(GH, ['api', `repos/${repo}/releases/assets/${asset.id}`,
    '-H', 'Accept: application/octet-stream'], { maxBuffer: 32 * 1024 * 1024 });
  return { draft: item.draft, bytes };
}

function preparePages() {
  const { GITHUB_REF, GITHUB_SHA, GITHUB_REPOSITORY } = process.env;
  assert.equal(GITHUB_REPOSITORY, repo);
  assert.equal(GITHUB_REF, ref);
  const message = verifiedTag(GITHUB_SHA);
  const site = release();
  assert(site?.draft && site.bytes, `Expected a draft with ${name}`);
  checkMessage(message, GITHUB_SHA, hash('sha256', site.bytes));
  checkArchive(site.bytes);
  mkdirSync('dist');
  run('tar', ['-xzf', '-', '-C', 'dist'], site.bytes);
}

async function verifyPages(files) {
  const deadline = AbortSignal.timeout(11 * 60_000);
  while (!deadline.aborted) {
    let url;
    try {
      for (const [path, expected] of Object.entries(files)) {
        url = `https://landstrip.github.io${path}`;
        const response = await fetch(url, {
          cache: 'no-store', redirect: 'error',
          signal: AbortSignal.any([deadline, AbortSignal.timeout(10_000)]),
        });
        if (response.status !== 200) {
          await response.body?.cancel();
          throw new Error(`HTTP ${response.status}`);
        }
        const actual = Buffer.from(await response.arrayBuffer());
        assert(actual.equals(expected), `Content differs from ${name}`);
      }
      return;
    } catch (error) {
      console.error(`${url}: ${error.message}`);
      if (!deadline.aborted) await delay(10_000);
    }
  }
  throw new Error(`Timed out verifying the live Pages site against ${name}`);
}

async function publish(checkOnly) {
  assert(isAbsolute(assets), 'ASSETS must be an absolute path');
  const files = readdirSync(assets, { withFileTypes: true });
  assert(files.length === 1 && files[0].isFile() && files[0].name === name,
    `Expected only ${name} in ${assets}`);
  const path = join(assets, name);
  const bytes = readFileSync(path);
  const expected = checkArchive(bytes);
  const pages = api('pages');
  if (pages.public !== true) throw new Error(`${repo}: make the Pages site public`);
  if (pages.build_type !== 'workflow') {
    throw new Error(`${repo}: Pages build_type is ${pages.build_type}; ` +
      'select GitHub Actions under Settings > Pages > Source');
  }
  const existing = release();
  if (existing?.bytes) assert(bytes.equals(existing.bytes), `Remote ${name} differs`);
  if (checkOnly) return;

  const commit = run('git', ['rev-parse', '--verify', 'HEAD']);
  const tag = run('git', ['show-ref', '--verify', '--hash', ref]);
  run('git', ['verify-tag', tag]);
  assert.equal(run('git', ['rev-parse', '--verify', `${tag}^{commit}`]), commit);
  const digest = hash('sha256', bytes);
  checkMessage(run('git', ['cat-file', 'tag', tag]), commit, digest);
  checkMessage(verifiedTag(commit, tag), commit, digest);
  if (existing && !existing.draft) return;

  if (!existing) {
    run(GH, ['release', 'create', version, '--repo', repo, '--verify-tag', '--draft',
      '--target', commit, '--title', version, '--notes', '']);
  }
  if (!existing?.bytes) {
    run(GH, ['release', 'upload', version, path, '--repo', repo]);
    const draft = release();
    assert(draft?.draft && draft.bytes?.equals(bytes), `Failed to verify uploaded ${name}`);
  }
  const url = run(GH, ['workflow', 'run', 'publish-site.yml', '--repo', repo,
    '--ref', version, '-f', `version=${version}`]);
  const prefix = `https://github.com/${repo}/actions/runs/`;
  const id = url.slice(prefix.length);
  assert(url.startsWith(prefix) && /^\d+$/.test(id), 'Expected the dispatched run URL from gh');
  execFileSync(GH, ['run', 'watch', id, '--repo', repo, '--exit-status'], { stdio: 'inherit' });
  await verifyPages(expected);
  verifiedTag(commit, tag);
  const draft = release();
  assert(draft?.draft && draft.bytes?.equals(bytes), 'Draft changed during deployment');
  run(GH, ['release', 'edit', version, '--repo', repo, '--tag', version,
    '--verify-tag', '--draft=false']);
  const published = release();
  assert(published?.draft === false && published.bytes.equals(bytes),
    `Failed to verify public release ${version}`);
}

switch (process.argv[2]) {
  case 'publish-check': await publish(true); break;
  case 'publish': await publish(false); break;
  case 'pages': preparePages(); break;
  default: throw new Error('Expected publish-check, publish or pages');
}
