import { test } from '@TestFixture';

test.describe('BK-228: Public API contract', { tag: ['@medium', '@regression'] }, () => {
  test(
    'BK-228: should document the branch filter and the repository settings route in the OpenAPI spec',
    async ({ api }) => {
      await api.contract.verifyRunBranchFilterAndRepositorySettingsAreDocumented();
    },
  );
});
