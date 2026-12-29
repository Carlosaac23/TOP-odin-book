import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  bioSchema,
  commentBodySchema,
  displayNameSchema,
  postBodySchema,
  profileSchema,
} from '../src/lib/validation.ts';

for (const [name, schema] of [
  ['post', postBodySchema],
  ['comment', commentBodySchema],
] as const) {
  test(`${name} limits apply after trimming`, () => {
    assert.equal(schema.parse('  A thought\n'), 'A thought');
    assert.equal(schema.safeParse(' \n ').success, false);
    assert.equal(schema.parse(` ${'a'.repeat(200)} `).length, 200);
    assert.equal(schema.safeParse('a'.repeat(201)).success, false);
  });
}

test('profile names require 1–30 trimmed characters and bios allow 0–200', () => {
  assert.equal(displayNameSchema.safeParse('  ').success, false);
  assert.equal(displayNameSchema.parse(` ${'a'.repeat(30)} `).length, 30);
  assert.equal(displayNameSchema.safeParse('a'.repeat(31)).success, false);
  assert.equal(bioSchema.parse('  '), '');
  assert.equal(bioSchema.parse(` ${'a'.repeat(200)} `).length, 200);
  assert.equal(bioSchema.safeParse('a'.repeat(201)).success, false);
  assert.deepEqual(profileSchema.parse({ displayName: ' Reader ', bio: ' Hello ' }), {
    displayName: 'Reader',
    bio: 'Hello',
  });
});
