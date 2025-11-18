/**
 * Register module path aliases
 * This allows using @app-core/* and @app/* imports
 */

const moduleAlias = require('module-alias');
const path = require('path');

moduleAlias.addAliases({
  '@app-core': path.join(__dirname, 'core'),
  '@app/services': path.join(__dirname, 'services'),
  '@app/messages': path.join(__dirname, 'messages'),
  '@app/middlewares': path.join(__dirname, 'middlewares'),
  '@app': __dirname,
});