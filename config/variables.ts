/**
 * KATA Architecture - Environment Variables Configuration
 *
 * PROJECT-OWNED. `bun sync` never overwrites this file: every project adapts
 * its environments, its URLs, its credential map and its auth endpoints, and
 * that adaptation is the point.
 *
 * The synced half is `config/variables.core.ts`. It holds the `.env` bootstrap,
 * the Atlassian instance-resolver wiring, and the TMS / browser / reporting
 * blocks that synced code reads.
 *
 * WHAT TO EDIT HERE: `Environment`, `envDataMap`, the credential maps, and the
 * `auth` block. Everything else is imported and should be changed upstream.
 *
 * Usage:
 *   import { config, env } from '@variables';
 */

import {
  BROWSER_CONFIG,
  CORE_ENV,
  REPORTING_CONFIG,
  TMS_CONFIG,
} from './variables.core';

// ============================================
// Environment Type Definitions
// ============================================

export type Environment = 'local' | 'staging'; // Add more when needed (e.g., 'production')

// ============================================
// Test-User Credentials (variables from .env)
// ============================================

const {
  // === Test User Credentials (only current TEST_ENV required) ===
  LOCAL_USER_EMAIL, // Used when TEST_ENV=local
  LOCAL_USER_PASSWORD, // Used when TEST_ENV=local
  STAGING_USER_EMAIL, // Used when TEST_ENV=staging
  STAGING_USER_PASSWORD, // Used when TEST_ENV=staging

  // === Secondary role identities (optional — only needed by TCs that must
  // log in as a non-owner actor, e.g. BK-486/TC7, BK-487/TC13) ===
  LOCAL_MEMBER_EMAIL = '',
  LOCAL_MEMBER_PASSWORD = '',
  LOCAL_VIEWER_EMAIL = '',
  LOCAL_VIEWER_PASSWORD = '',
  STAGING_MEMBER_EMAIL = '',
  STAGING_MEMBER_PASSWORD = '',
  STAGING_VIEWER_EMAIL = '',
  STAGING_VIEWER_PASSWORD = '',

  // === Non-member identity (optional — only needed by TCs that must log in
  // as a real user deliberately excluded from a target workspace, e.g.
  // BK-569/TC7's membership-403 vs capability-403 distinction) ===
  LOCAL_NON_MEMBER_EMAIL = '',
  LOCAL_NON_MEMBER_PASSWORD = '',
  STAGING_NON_MEMBER_EMAIL = '',
  STAGING_NON_MEMBER_PASSWORD = '',
} = process.env;

const userCredentialsMap: Record<Environment, { email: string, password: string }> = {
  local: {
    email: LOCAL_USER_EMAIL ?? '',
    password: LOCAL_USER_PASSWORD ?? '',
  },
  staging: {
    email: STAGING_USER_EMAIL ?? '',
    password: STAGING_USER_PASSWORD ?? '',
  },
};

/** The names `.env` uses for each environment's pair, for the error message only. */
const userCredentialVarNames: Record<Environment, { email: string, password: string }> = {
  local: { email: 'LOCAL_USER_EMAIL', password: 'LOCAL_USER_PASSWORD' },
  staging: { email: 'STAGING_USER_EMAIL', password: 'STAGING_USER_PASSWORD' },
};

// Secondary role identities — optional, empty string when not provisioned
// for the current TEST_ENV (only staging has them provisioned as of BK-264).
const memberCredentialsMap: Record<Environment, { email: string, password: string }> = {
  local: { email: LOCAL_MEMBER_EMAIL, password: LOCAL_MEMBER_PASSWORD },
  staging: { email: STAGING_MEMBER_EMAIL, password: STAGING_MEMBER_PASSWORD },
};
const viewerCredentialsMap: Record<Environment, { email: string, password: string }> = {
  local: { email: LOCAL_VIEWER_EMAIL, password: LOCAL_VIEWER_PASSWORD },
  staging: { email: STAGING_VIEWER_EMAIL, password: STAGING_VIEWER_PASSWORD },
};
const nonMemberCredentialsMap: Record<Environment, { email: string, password: string }> = {
  local: { email: LOCAL_NON_MEMBER_EMAIL, password: LOCAL_NON_MEMBER_PASSWORD },
  staging: { email: STAGING_NON_MEMBER_EMAIL, password: STAGING_NON_MEMBER_PASSWORD },
};

// ============================================
// Environment Detection
// ============================================

export const env = {
  ...CORE_ENV,
  current: CORE_ENV.current as Environment,
  isLocal: CORE_ENV.current === 'local',
  isStaging: CORE_ENV.current === 'staging',
} as const;

// ============================================
// ENV DATA Mapping (hardcoded - not secrets because these are not sensitive data like credentials)
// ============================================

const { STAGING_BASE_URL, STAGING_API_URL } = process.env;

const envDataMap: Record<
  Environment,
  { base: string, api: string, user: { email: string, password: string } }
> = {
  local: {
    base: 'http://localhost:3000',
    api: 'http://localhost:3000/api/v1',
    user: userCredentialsMap.local,
  },
  staging: {
    base: STAGING_BASE_URL || 'https://staging-upexbunkai.vercel.app',
    api: STAGING_API_URL || 'https://staging-upexbunkai.vercel.app/api/v1',
    user: userCredentialsMap.staging,
  },
};

// The point of use for TEST_ENV: an undeclared value names itself and the valid ones.
function resolveEnvData(): (typeof envDataMap)[Environment] {
  const data: (typeof envDataMap)[Environment] | undefined = envDataMap[env.current];
  if (data === undefined) {
    throw new Error(
      `TEST_ENV=${String(env.current)} names an environment this project does not declare. `
      + `Valid values (config/variables.ts envDataMap): ${Object.keys(envDataMap).join(', ')}. `
      + 'Add the environment there (and to the Environment type) or fix TEST_ENV in .env.',
    );
  }
  return data;
}
const envData = resolveEnvData();

/**
 * The active environment's test user, read at the point of use. Throws a named
 * error when either half is empty instead of failing later as a rejected login.
 */
function readTestUser(): { email: string, password: string } {
  const user = envData.user;
  if (user.email !== '' && user.password !== '') { return user; }
  const names = userCredentialVarNames[env.current];
  const missing = [user.email === '' ? names.email : null, user.password === '' ? names.password : null]
    .filter((n): n is string => n !== null);
  throw new Error(
    `Test user for TEST_ENV=${env.current} is not set: ${missing.join(', ')} `
    + '(declared in config/variables.ts, values in .env).',
  );
}

// ============================================
// Main Configuration Object
// ============================================

export const config = {
  // URLs - selected by TEST_ENV from urlMap
  baseUrl: envData.base,
  apiUrl: envData.api,

  // Authentication config (UPEX Dojo endpoints - relative to apiUrl)
  auth: {
    loginEndpoint: '/auth/signin',
    tokenEndpoint: '/auth/signin', // Endpoint to intercept for token (used by page.waitForResponse)
    meEndpoint: '/me',
    tokenLifetimeSeconds: 86400, // 24 hours (1 day)
    // Storage paths for authenticated sessions
    storageStatePath: '.auth/user.json',
    apiStatePath: '.auth/api-state.json',
    // One cached identity per role, written by api-setup (ADR-0029)
    identityStatePath: (role: string) => `.auth/identities/${role}.json`,
  },

  // Test User (configure in .env). A getter: validated on first read, by name.
  get testUser(): { email: string, password: string } {
    return readTestUser();
  },

  // Secondary role identities (configure in .env) — empty email/password
  // when not provisioned for the current TEST_ENV; consumers must check
  // before use (e.g. skip/fixme the TC rather than logging in with '').
  testMember: memberCredentialsMap[env.current],
  testViewer: viewerCredentialsMap[env.current],
  testNonMember: nonMemberCredentialsMap[env.current],

  // TMS / Browser / Reporting — synced (config/variables.core.ts)
  tms: TMS_CONFIG,
  browser: BROWSER_CONFIG,
  reporting: REPORTING_CONFIG,
} as const;
