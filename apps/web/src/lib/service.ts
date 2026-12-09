/** Process-level metadata shared by routes. */
export const SERVICE_NAME = 'docflow-web';
export const SERVICE_VERSION = process.env.npm_package_version ?? '0.1.0';
export const STARTED_AT = new Date();
