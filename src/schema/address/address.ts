import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Addresses, Address, Args, CreateAddressArgs } from './types';
import { GraphQLError } from 'graphql';
import type { ContextType } from '../../types';

const addressFile = path.join(__dirname, '../../../data/addresses.json');

const readAddresses = (): Addresses => {
  return JSON.parse(readFileSync(addressFile, 'utf8'));
};

export const getAddress = (_: any, args: Args, context: any): Address => {
  context.logger.info('getAddress', 'Enter resolver');
  const addresses = readAddresses();
  if (Object.prototype.hasOwnProperty.call(addresses, args.username)) {
    context.logger.info('getAddress', 'Returning address');
    return addresses[args.username];
  }
  context.logger.error('getAddress', 'No address found');
  throw new GraphQLError('No address found in getAddress resolver');
};

export const createAddress = (_: unknown, { username, address }: CreateAddressArgs, context: ContextType): Address => {
  context.logger.info('createAddress: Enter resolver');
  const addresses = readAddresses();
  if (Object.prototype.hasOwnProperty.call(addresses, username)) {
    context.logger.error('createAddress: Address already exists');
    throw new GraphQLError('Address already exists for this username');
  }

  const updated = { ...addresses, [username]: address };
  writeFileSync(addressFile, JSON.stringify(updated, null, 2) + '\n', 'utf8');
  context.logger.info('createAddress: Address saved');
  return address;
};
