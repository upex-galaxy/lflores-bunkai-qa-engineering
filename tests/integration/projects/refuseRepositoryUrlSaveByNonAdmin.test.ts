import type { IdentityRole } from '@data/types';

import { QA_WORKSPACE_CI_PROJECT_ID } from '@data/constants';
import { expect, test } from '@TestFixture';
import { isIdentityProvisioned, useIdentity } from '@utils/auth';

const CURRENT_URL = 'https://github.com/acme/web-store';
const NON_ADMIN_ROLES: IdentityRole[] = ['member', 'viewer'];

test.describe('BK-228: Repository URL role guard', { tag: ['@high', '@regression'] }, () => {
  for (const role of NON_ADMIN_ROLES) {
    test(`BK-228: should refuse saving the repository URL when the actor is ${role}`, async ({ api }) => {
      test.skip(!isIdentityProvisioned(role), `BK-2313: ${role} identity not provisioned for this environment`);

      await useIdentity(api, 'owner', { withSession: true });
      api.clearAuthToken();
      const [savedResponse, saved] = await api.projects.saveRepositorySettings(QA_WORKSPACE_CI_PROJECT_ID, { repository_url: CURRENT_URL });
      expect(savedResponse.status()).toBe(200);
      expect(saved.repository_settings.repository_url).toBe(CURRENT_URL);

      await useIdentity(api, role, { withSession: true });
      api.clearAuthToken();

      await api.projects.rejectRepositoryUrlSaveForNonAdmin({
        projectId: QA_WORKSPACE_CI_PROJECT_ID,
        currentUrl: CURRENT_URL,
        newUrl: `https://github.com/acme/${api.data.createTestId('web-store')}`,
      });
    });
  }
});
