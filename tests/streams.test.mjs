// Checks src/data/streams.json, which the Update streams workflow rewrites every 30 minutes.
// countries.ts imports it with `as Stream[]`, so TypeScript would not catch a bad entry.
// Node built-ins only, so the workflow can run it before pushing without npm install.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const path = process.env.STREAMS_JSON ?? new URL('../src/data/streams.json', import.meta.url);
const streams = JSON.parse(readFileSync(path, 'utf8'));

const KEYS = new Set(['id', 'country', 'lat', 'lng', 'name', 'animals', 'youtube', 'source', 'status']);
const YOUTUBE_KEYS = new Set(['videoId', 'channelId', 'match']);
const LANGS = ['zh-TW', 'en'];

const isText = (v) => typeof v === 'string' && v.trim() !== '';

test('streams.json is a non-empty array', () => {
  assert.ok(Array.isArray(streams));
  assert.ok(streams.length > 0);
});

test('stream ids are unique kebab-case', () => {
  const seen = new Set();
  for (const s of streams) {
    assert.match(s.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, `bad id: ${s.id}`);
    assert.ok(!seen.has(s.id), `duplicate id: ${s.id}`);
    seen.add(s.id);
  }
});

test('every stream matches the Stream type in src/data/types.ts', () => {
  for (const s of streams) {
    const where = `stream ${s.id}`;
    for (const k of Object.keys(s)) assert.ok(KEYS.has(k), `${where}: unknown key ${k}`);
    assert.match(s.country, /^[A-Z]{2}$/, `${where}: country must be ISO alpha-2`);
    assert.ok(Number.isFinite(s.lat) && s.lat >= -90 && s.lat <= 90, `${where}: lat out of range`);
    assert.ok(Number.isFinite(s.lng) && s.lng >= -180 && s.lng <= 180, `${where}: lng out of range`);
    for (const field of ['name', 'animals']) {
      for (const lang of LANGS) assert.ok(isText(s[field]?.[lang]), `${where}: missing ${field}.${lang}`);
    }
    assert.ok(isText(s.source), `${where}: missing source`);
    if ('status' in s) assert.ok(['replay', 'offline'].includes(s.status), `${where}: bad status ${s.status}`);

    const yt = s.youtube;
    assert.equal(typeof yt, 'object', `${where}: missing youtube`);
    for (const k of Object.keys(yt)) assert.ok(YOUTUBE_KEYS.has(k), `${where}: unknown youtube.${k}`);
    assert.match(yt.channelId, /^UC[\w-]{22}$/, `${where}: bad youtube.channelId`);
    if ('videoId' in yt) assert.match(yt.videoId, /^[\w-]{11}$/, `${where}: bad youtube.videoId`);
    if ('match' in yt) assert.ok(isText(yt.match), `${where}: empty youtube.match`);
  }
});
