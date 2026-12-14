// Boost-X entry validator (Node 22, standard library only, no network).
// Reads POSTS.json beside this file (or in MAKEFUN_BOT_DIR), checks that it
// names 1-4 public X post addresses from one account with distinct ids,
// then copies the validated list to the output directory as POSTS.json.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '.';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  console.error(`POSTS.json invalid: ${message}`);
  process.exit(1);
}

let raw: string;
try {
  raw = readFileSync(join(botDir, 'POSTS.json'), 'utf8');
} catch (err) {
  fail(`could not be read from ${botDir}: ${(err as Error).message}`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw!);
} catch (err) {
  fail(`not valid JSON: ${(err as Error).message}`);
}

const posts = (parsed as { posts?: unknown })?.posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  fail('expected { "posts": [...] } with 1 to 4 addresses');
}

const pattern = /^https:\/\/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;
const handles = new Set<string>();
const ids = new Set<string>();
for (const post of posts as unknown[]) {
  if (typeof post !== 'string') fail('every post address must be a string');
  const match = pattern.exec(post.trim());
  if (!match) fail(`not an X post address: ${post}`);
  handles.add(match[1].toLowerCase());
  if (ids.has(match[2])) fail(`duplicate post id: ${match[2]}`);
  ids.add(match[2]);
}
if (handles.size !== 1) fail('all posts must come from one X account');

mkdirSync(outputDir, { recursive: true });
const cleaned = (posts as string[]).map((p) => p.trim());
writeFileSync(join(outputDir, 'POSTS.json'), JSON.stringify({ posts: cleaned }, null, 2) + '\n');
console.log(
  `POSTS.json ok: ${cleaned.length} post(s) from @${[...handles][0]}, ids ${[...ids].join(', ')}`,
);
