import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { assertSafeTestDatabaseUrl } from '../src/helpers/test-database.js';

describe('test database guard', () => {
  it('rejects an application endpoint after normalizing -pooler hosts', () => {
    const pooledApplicationUrl =
      'postgresql://user:pass@ep-example-pooler.us-east-2.aws.neon.tech/odin_book_test?sslmode=require';
    const directTestUrl =
      'postgresql://user:pass@ep-example.us-east-2.aws.neon.tech/odin_book_test?sslmode=require';

    assert.throws(
      () => assertSafeTestDatabaseUrl(directTestUrl, [pooledApplicationUrl]),
      /must not target the application database/
    );
  });

  it('allows a local disposable test database matching the application urls', () => {
    const localUrl = 'postgresql://postgres:test@127.0.0.1:5432/odin_test?sslmode=disable';

    assert.doesNotThrow(() =>
      assertSafeTestDatabaseUrl(localUrl, [localUrl, localUrl], { allowLocalEquality: true })
    );
    assert.throws(
      () => assertSafeTestDatabaseUrl(localUrl, [localUrl]),
      /must not target the application database/
    );
  });

  it('rejects an application endpoint with a percent-encoded database name', () => {
    const testUrl = 'postgresql://test:example@ep-example.neon.tech/odin%5Ftest';
    const applicationUrl = 'postgresql://app:example@ep-example.neon.tech/odin_test';

    assert.throws(
      () => assertSafeTestDatabaseUrl(testUrl, [applicationUrl]),
      error => {
        assert.match(error.message, /must not target the application database/);
        assert.equal(error.message.includes('test:example'), false);
        assert.equal(error.message.includes('app:example'), false);
        return true;
      }
    );
  });

  it('treats local host aliases as the same database for equality checks', () => {
    const testUrl = 'postgresql://postgres:test@127.0.0.1:5432/odin_test';
    const applicationUrls = [
      'postgresql://postgres:test@localhost:5432/odin_test',
      'postgresql://postgres:test@[::1]:5432/odin_test',
    ];

    for (const applicationUrl of applicationUrls) {
      assert.throws(
        () => assertSafeTestDatabaseUrl(testUrl, [applicationUrl]),
        /must not target the application database/
      );
      assert.doesNotThrow(() =>
        assertSafeTestDatabaseUrl(testUrl, [applicationUrl], { allowLocalEquality: true })
      );
    }
  });

  it('requires a test database name marker and a valid connection url', () => {
    assert.throws(
      () => assertSafeTestDatabaseUrl('postgresql://user:pass@example.com/neondb', []),
      /dedicated test database/
    );
    assert.throws(() => assertSafeTestDatabaseUrl('not-a-url', []), /valid connection URL/);
  });
});
