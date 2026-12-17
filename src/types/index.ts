import { Logger } from '../logger';

export type ContextType = {
  request: Request;
  client: string;
  requestId: string;
  logger: Logger;
};
