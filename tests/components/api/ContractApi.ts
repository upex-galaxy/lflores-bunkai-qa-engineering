import type { APIResponse } from '@playwright/test';
import type { TestContextOptions } from '@TestContext';

import { ApiBase } from '@api/ApiBase';
import { expect } from '@playwright/test';
import { atc } from '@utils/decorators';

export interface OpenApiDocument {
  paths: Record<string, Record<string, { parameters?: { name: string, in: string }[] }>>
}

const DOCUMENT_ROUTE = '/api/openapi';
const RUN_REPORT_PATH = '/api/v1/projects/{id}/runs/report';
const REPOSITORY_SETTINGS_PATH = '/api/v1/projects/{id}/repository-settings';

export class ContractApi extends ApiBase {
  constructor(options: TestContextOptions) {
    super(options);
  }

  @atc('BK-2317')
  async verifyRunBranchFilterAndRepositorySettingsAreDocumented(): Promise<[APIResponse, OpenApiDocument]> {
    const response = await this.request.get(new URL(DOCUMENT_ROUTE, this.apiBaseUrl).toString());
    expect(response.status()).toBe(200);

    const document = (await response.json()) as OpenApiDocument;

    expect(document.paths[RUN_REPORT_PATH]?.get?.parameters).toContainEqual(
      expect.objectContaining({ name: 'branch', in: 'query' }),
    );
    expect(Object.keys(document.paths[REPOSITORY_SETTINGS_PATH] ?? {})).toEqual(
      expect.arrayContaining(['get', 'put']),
    );

    return [response, document];
  }
}
