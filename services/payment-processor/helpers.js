
const SUPPORTED_CURRENCIES = ["NGN", "USD", "GBP", "GHS"];

// --- Response Creators ---

const createSuccessResponse = (parsed, updatedDebitAccount, updatedCreditAccount, originalAccounts) => {
  // Keep only the two involved accounts in the same order as originalAccounts
  const resultAccounts = (originalAccounts || [])
    .filter((acc) => acc.id === updatedDebitAccount.id || acc.id === updatedCreditAccount.id)
    .map((acc) => {
      if (acc.id === updatedDebitAccount.id) return updatedDebitAccount;
      if (acc.id === updatedCreditAccount.id) return updatedCreditAccount;
      return acc;
    });

  return {
    ...parsed,
    status: "successful",
    status_reason: "Transaction executed successfully",
    status_code: "AP00",
    accounts: resultAccounts,
  };
};

const createPendingResponse = (parsed, originalAccounts) => {
  const resultAccounts = (originalAccounts || [])
    .filter((acc) => acc.id === parsed.debit_account || acc.id === parsed.credit_account)
    .map((acc) => ({
      id: acc.id,
      balance: acc.balance,
      balance_before: acc.balance,
      currency: (acc.currency || '').toUpperCase(),
    }));

  return {
    ...parsed,
    status: "pending",
    status_reason: "Transaction is pending execution and will be processed on the specified date.",
    status_code: "AP02",
    accounts: resultAccounts,
  };
};

const createErrorResponse = (details) => {
  const base = {
    type: null,
    amount: null,
    currency: null,
    debit_account: null,
    credit_account: null,
    execute_by: null,
    status: "failed",
    accounts: [],
  };

  const response = { ...base, ...details };

  // If original accounts provided and debit/credit ids available, include only those two in request order
  if (details && Array.isArray(details.accounts) && (details.debit_account || details.credit_account)) {
    const filtered = details.accounts
      .filter((acc) => acc.id === details.debit_account || acc.id === details.credit_account)
      .map((acc) => ({
        id: acc.id,
        balance: acc.balance,
        balance_before: acc.balance,
        currency: (acc.currency || '').toUpperCase(),
      }));

    response.accounts = filtered;
    return response;
  }

  // If accounts provided but no debit/credit info, return empty accounts array (unparseable case)
  response.accounts = [];
  return response;
};

// --- Validation and Execution ---

const validateAndExecute = (parsed, accounts) => {
  // Rule: AM01 - Invalid amount
  if (!Number.isInteger(parsed.amount) || parsed.amount <= 0) {
    return createErrorResponse({
      ...parsed,
      status_reason: "Invalid amount: must be a positive integer",
      status_code: "AM01",
      accounts,
    });
  }

  // Rule: CU02 - Unsupported currency
  if (!parsed.currency || !SUPPORTED_CURRENCIES.includes(parsed.currency)) {
    return createErrorResponse({
      ...parsed,
      status_reason: `Unsupported currency. Only ${SUPPORTED_CURRENCIES.join(", ")} are supported`,
      status_code: "CU02",
      accounts,
    });
  }

  const debitAcc = (accounts || []).find((a) => a.id === parsed.debit_account);
  const creditAcc = (accounts || []).find((a) => a.id === parsed.credit_account);

  // Rule: AC03 - Account not found
  if (!debitAcc || !creditAcc) {
    return createErrorResponse({
      ...parsed,
      status_reason: `Account not found: ${!debitAcc ? parsed.debit_account : parsed.credit_account}`,
      status_code: "AC03",
      accounts,
    });
  }

  // Rule: AC02 - Same account
  if (debitAcc.id === creditAcc.id) {
    return createErrorResponse({
      ...parsed,
      status_reason: "Debit and credit accounts cannot be the same",
      status_code: "AC02",
      accounts,
    });
  }

  // Rule: CU01 - Currency mismatch
  if ((debitAcc.currency || '').toUpperCase() !== parsed.currency || (creditAcc.currency || '').toUpperCase() !== parsed.currency) {
    return createErrorResponse({
      ...parsed,
      status_reason: "Currency mismatch between instruction and accounts",
      status_code: "CU01",
      accounts,
    });
  }

  // Rule: AC01 - Insufficient funds
  if (debitAcc.balance < parsed.amount) {
    return createErrorResponse({
      ...parsed,
      status_reason: `Insufficient funds in account ${debitAcc.id}: has ${debitAcc.balance} ${debitAcc.currency}, needs ${parsed.amount} ${debitAcc.currency}`,
      status_code: "AC01",
      accounts,
    });
  }

  // Date Validation and Logic
  if (parsed.execute_by) {
    // Validate YYYY-MM-DD without regex
    const parts = parsed.execute_by.split('-');
    if (parts.length !== 3) {
      return createErrorResponse({
        ...parsed,
        status_reason: 'Invalid date format. Use YYYY-MM-DD',
        status_code: 'DT01',
        accounts,
      });
    }
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
      return createErrorResponse({
        ...parsed,
        status_reason: 'Invalid date format. Use YYYY-MM-DD',
        status_code: 'DT01',
        accounts,
      });
    }

    const executeDate = new Date(parsed.execute_by);
    if (isNaN(executeDate.getTime())) {
      return createErrorResponse({
        ...parsed,
        status_reason: 'Invalid date format. Use YYYY-MM-DD',
        status_code: 'DT01',
        accounts,
      });
    }

    const currentDate = new Date();
    executeDate.setUTCHours(0, 0, 0, 0);
    currentDate.setUTCHours(0, 0, 0, 0);

    if (executeDate > currentDate) {
      return createPendingResponse(parsed, accounts);
    }
  }

  // --- If all validations pass, execute transaction ---
  const updatedDebitAccount = {
    id: debitAcc.id,
    balance: debitAcc.balance - parsed.amount,
    balance_before: debitAcc.balance,
    currency: (debitAcc.currency || '').toUpperCase(),
  };

  const updatedCreditAccount = {
    id: creditAcc.id,
    balance: creditAcc.balance + parsed.amount,
    balance_before: creditAcc.balance,
    currency: (creditAcc.currency || '').toUpperCase(),
  };

  return createSuccessResponse(parsed, updatedDebitAccount, updatedCreditAccount, accounts);
};

module.exports = {
  validateAndExecute,
  createErrorResponse,
  createPendingResponse,
};
