import winston from 'winston';

export class Logger {
  private readonly winston: winston.Logger;

  constructor(requestId: string, client: string) {
    this.winston = winston.createLogger({
      level: 'info',
      defaultMeta: { requestId, client },
      format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
      transports: [new winston.transports.Console()],
    });
  }

  info(message: string, meta?: object) {
    this.winston.info(message, meta);
  }

  error(message: string, meta?: object) {
    this.winston.error(message, meta);
  }

  warn(message: string, meta?: object) {
    this.winston.warn(message, meta);
  }
}
