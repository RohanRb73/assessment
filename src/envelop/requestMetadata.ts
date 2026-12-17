import { isAsyncIterable } from '@envelop/core';
import type { Plugin } from 'graphql-yoga';
import { v4 as uuid } from 'uuid';
import type { ContextType } from '../types';

export const requestMetadata: Plugin<{}, Pick<ContextType, 'requestId'>> = {
  onRequestParse({ serverContext }) {
    serverContext.requestId = uuid();
  },
  onResultProcess({ serverContext, result, setResult }) {
    if (isAsyncIterable(result)) return;

    const metadata = { requestId: serverContext.requestId };
    const response = Array.isArray(result)
      ? result.map(item => ({ ...item, metadata }))
      : { ...result, metadata };
    setResult(response);
  },
};
