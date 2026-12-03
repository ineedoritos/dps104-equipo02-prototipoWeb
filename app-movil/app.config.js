const { existsSync } = require('node:fs');

/**
 * Anade a `app.json` el archivo de Firebase, que no esta en git. En EAS llega
 * como variable de tipo archivo; en local, desde `./google-services.json`.
 */
module.exports = ({ config }) => {
  const archivo = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';
  return existsSync(archivo) ? { ...config, android: { ...config.android, googleServicesFile: archivo } } : config;
};
