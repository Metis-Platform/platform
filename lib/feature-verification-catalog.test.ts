import { describe, expect, it } from 'vitest'
import { featureVerificationCatalog, summarizeFeatureVerificationCatalog } from './feature-verification-catalog'

describe('feature verification catalog', () => {
  it('bundles the same valid tracked stories that CI enforces', () => {
    const catalog = featureVerificationCatalog()

    expect(catalog.version).toBe(1)
    expect(catalog.stories).toHaveLength(37)
    expect(catalog.stories.find(story => story.id === 'investor-create-buy-hold-deal')).toMatchObject({
      mode: 'mutation',
      evidence: { responseHeader: 'x-request-id', auditAction: 'DEAL_CREATED' },
      journey: { entryPoint: '/dashboard/deals/new?strategy=BUY_HOLD' },
    })
  })

  it('reports honest execution and QA-blocking totals', () => {
    expect(summarizeFeatureVerificationCatalog()).toEqual({
      total: 37,
      active: 1,
      mutation: 35,
      blocked: 36,
      critical: 20,
    })
  })
})
