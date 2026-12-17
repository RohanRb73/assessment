import type { Plugin } from '@envelop/core';
import { getOperationAST, GraphQLError } from 'graphql';
import { ContextType } from '../types';

export const buildHeaders = (): Plugin<ContextType> => {
  return {
    onParse({ context, extendContext }) {
      const client = context.request.headers.get('client')?.trim();
      if (!client) {
        throw new GraphQLError('The client header is required');
      }
      extendContext({ client });
    },
    onExecute({ args }) {
      const operation = getOperationAST(args.document, args.operationName);
      if (args.contextValue.client.toLowerCase() === 'strata' && operation?.operation === 'mutation') {
        throw new GraphQLError('The strata client can only run queries');
      }
    },
  };
};
