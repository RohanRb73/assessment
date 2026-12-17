import { readFileSync, writeFileSync } from 'node:fs';
import winston from 'winston';
import { validate as isUuid } from 'uuid';
import { Logger } from '../src/logger';
import { yoga } from './exectuor';

// Keeping resolver reads and writes in memory, separate from the developer's data.
jest.mock('node:fs', () => ({
  ...jest.requireActual('node:fs'),
  readFileSync: jest.fn(jest.requireActual('node:fs').readFileSync),
  writeFileSync: jest.fn(),
}));

const address = { street: '100 Main St', city: 'Dallas', zipcode: '75001', state: 'TX' };
const original = { jack: { ...address, city: 'Austin' } };
const query = 'query Read { address(username: "sam") { street city zipcode state } }';
const mutation = `
  mutation Create($address: AddressInput!) {
    createAddress(username: "sam", address: $address) { street city zipcode state }
  }
`;
let file: string;

beforeEach(() => {
  file = JSON.stringify(original);
  jest.mocked(readFileSync).mockImplementation((path, options) =>
    String(path).endsWith('addresses.json') ? file : jest.requireActual('node:fs').readFileSync(path, options)
  );
  jest.mocked(writeFileSync).mockImplementation((_path, data) => {
    file = String(data);
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

async function request(document: string, client: string | null, input: Partial<typeof address> = address, operationName?: string) {
  const response = await yoga.fetch('http://localhost/graphql', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(client === null ? {} : { client }),
    },
    body: JSON.stringify({ query: document, variables: { address: input }, operationName }),
  });
  const result = await response.json();
  expect(isUuid(result.metadata.requestId)).toBe(true);
  return result;
}

describe('createAddress', () => {
  test('persists the new address, preserves existing records and supports immediate reads', async () => {
    const created = await request(mutation, 'web');
    expect(created.data).toEqual({ createAddress: address });
    expect(JSON.parse(file)).toEqual({ ...original, sam: address });
    const retrieved = await request(query, 'strata');
    expect(retrieved.data).toEqual({ address });
  });

  test('rejects a duplicate without overwriting the first address', async () => {
    await request(mutation, 'web');
    const duplicate = await request(mutation, 'web', { ...address, city: 'Houston' });
    expect(duplicate.errors[0].message).toBe('Address already exists for this username');
    expect(writeFileSync).toHaveBeenCalledTimes(1);
    expect(JSON.parse(file).sam).toEqual(address);
  });

  test('requires state before writing', async () => {
    const result = await request(mutation, 'web', { ...address, state: undefined });
    expect(result.errors[0].message).toContain('state');
    expect(writeFileSync).not.toHaveBeenCalled();
  });
});

describe('client header', () => {
  test.each([null, '', '   '])('rejects queries and mutations with client %p', async client => {
    for (const document of [query, mutation]) {
      const result = await request(document, client);
      expect(result.errors[0].message).toBe('The client header is required');
    }
    expect(writeFileSync).not.toHaveBeenCalled();
  });

  test.each(['strata', 'STRATA'])('checks the selected operation for %s', async client => {
    const document = query.replace('"sam"', '"jack"') + mutation;
    const read = await request(document, client, address, 'Read');
    expect(read.data.address).toEqual(original.jack);
    const blocked = await request(document, client, address, 'Create');
    expect(blocked.errors[0].message).toBe('The strata client can only run queries');
    expect(writeFileSync).not.toHaveBeenCalled();
  });
});

test.each(['', '{', '{ unknownField }'])('returns metadata for invalid query %p', async document => {
  const result = await request(document, 'web');
  expect(result.errors[0].message).toBeTruthy();
  expect(writeFileSync).not.toHaveBeenCalled();
});

test('the logger includes request metadata at every supported level', () => {
  const logs = jest.spyOn(winston.transports.Console.prototype, 'log');
  const logger = new Logger('request-1', 'web');
  for (const level of ['info', 'warn', 'error'] as const) {
    logger[level]('test');
    expect(logs.mock.calls.at(-1)?.[0]).toMatchObject({ level, requestId: 'request-1', client: 'web' });
  }
});

test('concurrent requests log their own client and response request ID', async () => {
  const logs = jest.spyOn(winston.transports.Console.prototype, 'log');
  const [success, failure] = await Promise.all([
    request(query.replace('"sam"', '"jack"'), 'web'),
    request(query, 'mobile'),
  ]);
  expect(success.metadata.requestId).not.toBe(failure.metadata.requestId);
  const entries = logs.mock.calls.map(([entry]) => entry);
  const web = { client: 'web', requestId: success.metadata.requestId };
  const mobile = { client: 'mobile', requestId: failure.metadata.requestId };
  expect(entries).toHaveLength(4);
  expect(entries.filter(entry => expect.objectContaining(web).asymmetricMatch(entry))).toHaveLength(2);
  expect(entries).toEqual(expect.arrayContaining([
    expect.objectContaining({ ...mobile, level: 'info' }),
    expect.objectContaining({ ...mobile, level: 'error' }),
  ]));
});
