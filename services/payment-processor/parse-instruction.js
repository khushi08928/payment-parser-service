
const {
  validateAndExecute,
  createErrorResponse,
} = require("./helpers");

// Helper: check if a string is a positive integer string (no decimals, no signs)
const isPositiveIntegerString = (s) => {
  if (typeof s !== 'string') return false;
  if (s.trim() === '') return false;
  if (s.indexOf('.') !== -1) return false; // reject decimals
  // all characters must be digits
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch < '0' || ch > '9') return false;
  }
  // leading zeros are acceptable (treated as integer)
  return true;
};

// Helper: validate account id characters (letters, numbers, hyphens, periods, @)
const isValidAccountId = (id) => {
  if (typeof id !== 'string' || id.length === 0) return false;
  for (let i = 0; i < id.length; i++) {
    const ch = id[i];
    const code = ch.charCodeAt(0);
    const isAlpha = (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
    const isDigit = code >= 48 && code <= 57;
    if (isAlpha || isDigit) continue;
    if (ch === '-' || ch === '.' || ch === '@') continue;
    return false;
  }
  return true;
};

const parseInstruction = (payload) => {
  const { instruction, accounts } = payload || {};

  if (!instruction || typeof instruction !== 'string') {
    return createErrorResponse({
      status_reason: 'Malformed instruction: instruction is missing or invalid',
      status_code: 'SY03',
    });
  }

  // Normalize: collapse common whitespace (spaces, tabs, CR/LF), trim, and lowercase
  let temp = instruction.trim();
  // Replace tabs/newlines/carriage returns by spaces (string replace in loop to avoid regex)
  while (temp.indexOf('\t') !== -1) temp = temp.replace('\t', ' ');
  while (temp.indexOf('\n') !== -1) temp = temp.replace('\n', ' ');
  while (temp.indexOf('\r') !== -1) temp = temp.replace('\r', ' ');
  // Collapse multiple spaces by splitting on literal space and rejoining
  const normalized = temp.split(' ').filter(part => part !== '').join(' ').toLowerCase();
  const parts = normalized.split(' ');

  const typeToken = parts[0];
  if (typeToken !== 'debit' && typeToken !== 'credit') {
    return createErrorResponse({
      status_reason: 'Malformed instruction: must start with DEBIT or CREDIT',
      status_code: 'SY01',
      accounts: accounts || [],
    });
  }

  const amountToken = parts[1];
  if (!isPositiveIntegerString(amountToken)) {
    return createErrorResponse({
      type: typeToken.toUpperCase(),
      status_reason: 'Invalid amount: must be a positive integer',
      status_code: 'AM01',
      accounts: accounts || [],
    });
  }
  const amount = parseInt(amountToken, 10);

  const currencyToken = parts[2];
  const currency = currencyToken ? currencyToken.toUpperCase() : null;

  let debitAccount = null;
  let creditAccount = null;

  // Parse according to formats using keyword positions and exact token checks
  if (typeToken === 'debit') {
    const fromIndex = parts.indexOf('from');
    const forIndex = parts.indexOf('for');
    if (fromIndex === -1 || forIndex === -1) {
      return createErrorResponse({
        type: 'DEBIT',
        amount,
        currency,
        status_reason: 'Malformed instruction: missing FROM or FOR sections',
        status_code: 'SY01',
        accounts: accounts || [],
      });
    }

    // Expect sequence: FROM ACCOUNT <id>
    if (parts[fromIndex + 1] !== 'account' || !parts[fromIndex + 2]) {
      return createErrorResponse({
        type: 'DEBIT',
        amount,
        currency,
        status_reason: 'Malformed instruction: expected "FROM ACCOUNT <id>"',
        status_code: 'SY01',
        accounts: accounts || [],
      });
    }
    debitAccount = parts[fromIndex + 2];

    // Expect sequence after FOR: FOR CREDIT TO ACCOUNT <id>
    if (
      parts[forIndex + 1] !== 'credit' ||
      parts[forIndex + 2] !== 'to' ||
      parts[forIndex + 3] !== 'account' ||
      !parts[forIndex + 4]
    ) {
      return createErrorResponse({
        type: 'DEBIT',
        amount,
        currency,
        status_reason: 'Malformed instruction: expected "FOR CREDIT TO ACCOUNT <id>"',
        status_code: 'SY01',
        accounts: accounts || [],
      });
    }
    creditAccount = parts[forIndex + 4];

  } else {
    // CREDIT format: CREDIT [amount] [currency] TO ACCOUNT [account_id] FOR DEBIT FROM ACCOUNT [account_id]
    const toIndex = parts.indexOf('to');
    const forIndex = parts.indexOf('for');
    if (toIndex === -1 || forIndex === -1) {
      return createErrorResponse({
        type: 'CREDIT',
        amount,
        currency,
        status_reason: 'Malformed instruction: missing TO or FOR sections',
        status_code: 'SY01',
        accounts: accounts || [],
      });
    }

    // Expect: TO ACCOUNT <id>
    if (parts[toIndex + 1] !== 'account' || !parts[toIndex + 2]) {
      return createErrorResponse({
        type: 'CREDIT',
        amount,
        currency,
        status_reason: 'Malformed instruction: expected "TO ACCOUNT <id>"',
        status_code: 'SY01',
        accounts: accounts || [],
      });
    }
    creditAccount = parts[toIndex + 2];

    // Expect: FOR DEBIT FROM ACCOUNT <id>
    if (
      parts[forIndex + 1] !== 'debit' ||
      parts[forIndex + 2] !== 'from' ||
      parts[forIndex + 3] !== 'account' ||
      !parts[forIndex + 4]
    ) {
      return createErrorResponse({
        type: 'CREDIT',
        amount,
        currency,
        status_reason: 'Malformed instruction: expected "FOR DEBIT FROM ACCOUNT <id>"',
        status_code: 'SY01',
        accounts: accounts || [],
      });
    }
    debitAccount = parts[forIndex + 4];
  }

  // Validate account id characters
  if (!isValidAccountId(debitAccount) || !isValidAccountId(creditAccount)) {
    return createErrorResponse({
      type: typeToken.toUpperCase(),
      amount,
      currency,
      debit_account: debitAccount,
      credit_account: creditAccount,
      status_reason: 'Invalid account id format',
      status_code: 'AC04',
      accounts: accounts || [],
    });
  }

  // ON date (optional)
  const onIndex = parts.indexOf('on');
  const execute_by = onIndex !== -1 && parts[onIndex + 1] ? parts[onIndex + 1] : null;

  const parsedInstruction = {
    type: typeToken.toUpperCase(),
    amount,
    currency,
    debit_account: debitAccount,
    credit_account: creditAccount,
    execute_by,
  };

  return validateAndExecute(parsedInstruction, accounts || []);
};

module.exports = parseInstruction;
