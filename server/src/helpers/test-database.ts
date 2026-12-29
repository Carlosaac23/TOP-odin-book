const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
const TEST_DATABASE_NAME_PATTERN = /test/i;

interface DatabaseTarget {
  normalized: string;
  isLocal: boolean;
  databaseName: string;
}

function parseDatabaseTarget(value: string, label: string): DatabaseTarget {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new Error(`${label} must be a valid connection URL`);
  }

  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') {
    throw new Error(`${label} must use the postgres or postgresql protocol`);
  }

  const hostname = url.hostname.toLowerCase();
  const isLocal = LOCAL_HOSTNAMES.has(hostname);
  const normalizedHost = isLocal ? 'local' : hostname.replace(/-pooler(?=\.|$)/g, '');
  let databaseName: string;

  try {
    databaseName = decodeURIComponent(url.pathname.replace(/^\//, ''));
  } catch {
    throw new Error(`${label} must contain a valid database name`);
  }

  const port = url.port || '5432';

  return {
    normalized: `postgresql://${normalizedHost}:${port}/${databaseName}`,
    isLocal,
    databaseName,
  };
}

export interface TestDatabaseGuardOptions {
  allowLocalEquality?: boolean;
}

export function assertSafeTestDatabaseUrl(
  testUrl: string,
  applicationUrls: ReadonlyArray<string | undefined>,
  options: TestDatabaseGuardOptions = {}
): void {
  const testTarget = parseDatabaseTarget(testUrl, 'TEST_DATABASE_URL');

  if (!testTarget.databaseName) {
    throw new Error('TEST_DATABASE_URL must include a database name');
  }

  if (!TEST_DATABASE_NAME_PATTERN.test(testTarget.databaseName)) {
    throw new Error(
      'TEST_DATABASE_URL must target a dedicated test database whose name contains "test"'
    );
  }

  for (const applicationUrl of applicationUrls) {
    if (!applicationUrl) {
      continue;
    }

    let applicationTarget: DatabaseTarget;

    try {
      applicationTarget = parseDatabaseTarget(applicationUrl, 'Application database URL');
    } catch {
      continue;
    }

    if (applicationTarget.normalized !== testTarget.normalized) {
      continue;
    }

    if (options.allowLocalEquality === true && testTarget.isLocal) {
      continue;
    }

    throw new Error('TEST_DATABASE_URL must not target the application database');
  }
}
