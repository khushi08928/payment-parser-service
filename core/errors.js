/**
 * Simplified error handling implementation
 */

// Error codes
const ERROR_CODE = {
  AUTHERR: 'AUTHERR',
  NOAUTHERR: 'NOAUTHERR',
  INVLDAUTHTOKEN: 'INVLDAUTHTOKEN',
  INACTIVEACCT: 'INACTIVEACCT',
  EXPIREDTOKEN: 'EXPIREDTOKEN',
  PERMERR: 'PERMERR',
  INVLDREQ: 'INVLDREQ',
  INVLDDATA: 'INVLDDATA',
  VALIDATIONERR: 'VALIDATIONERR',
  NOTFOUND: 'NOTFOUND',
  DUPLRCRD: 'DUPLRCRD',
  LIMITERR: 'LIMITERR',
  FEEERR: 'FEEERR',
  APPERR: 'APPERR',
  HTTPREQERR: 'HTTPREQERR',
};

/**
 * Application Error class
 */
class AppError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'AppError';
    this.code = code;
  }
}

/**
 * Throw an application error
 */
function throwAppError(message, code) {
  throw new AppError(message, code);
}

module.exports = {
  ERROR_CODE,
  AppError,
  throwAppError,
};