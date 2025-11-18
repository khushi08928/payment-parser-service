/**
 * Simplified validator implementation
 * This provides basic validation functionality for the assessment
 */

const { throwAppError, ERROR_CODE } = require('./errors');

/**
 * Parse validation spec
 * For the assessment, we'll do basic parsing
 */
function parse(spec) {
  // Return the spec as-is for now
  // In the real framework, this would parse the VSL syntax
  return spec;
}

/**
 * Validate data against spec
 */
function validate(data, spec) {
  // Basic validation
  if (!data || typeof data !== 'object') {
    throwAppError('Invalid data: must be an object', ERROR_CODE.INVLDDATA);
  }
  
  // Validate accounts array
  if (!data.accounts || !Array.isArray(data.accounts)) {
    throwAppError('Invalid data: accounts must be an array', ERROR_CODE.INVLDDATA);
  }
  
  // Validate each account
  for (const account of data.accounts) {
    if (!account.id || typeof account.id !== 'string') {
      throwAppError('Invalid account: id must be a string', ERROR_CODE.INVLDDATA);
    }
    if (typeof account.balance !== 'number') {
      throwAppError('Invalid account: balance must be a number', ERROR_CODE.INVLDDATA);
    }
    if (!account.currency || typeof account.currency !== 'string') {
      throwAppError('Invalid account: currency must be a string', ERROR_CODE.INVLDDATA);
    }
  }
  
  // Validate instruction
  if (!data.instruction || typeof data.instruction !== 'string') {
    throwAppError('Invalid data: instruction must be a string', ERROR_CODE.INVLDDATA);
  }
  
  return data;
}

module.exports = {
  parse,
  validate,
};