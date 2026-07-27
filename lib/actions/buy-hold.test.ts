import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ auth: vi.fn(), sync: vi.fn(), strategy: vi.fn(), jurisdiction: vi.fn(), property: vi.fn(), deal: vi.fn(), audit: vi.fn(), headers: vi.fn(), redirect: vi.fn(), events: vi.fn(), workflow: vi.fn() }))
vi.mock('@clerk/nextjs/server', () => ({ auth: mocks.auth }))
vi.mock('next/headers', () => ({ headers: mocks.headers }))
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }))
vi.mock('@/lib/sync-user', () => ({ syncUserToDatabase: mocks.sync }))
vi.mock('@/lib/entitlements', () => ({ hasStrategy: mocks.strategy }))
vi.mock('@/lib/buy-hold-events', () => ({ generateBuyHoldEvents: mocks.events }))
vi.mock('@/lib/workflow-rules', () => ({ applyTenantWorkflowRules: mocks.workflow }))
vi.mock('@/lib/db', () => ({ db: { jurisdiction: { findUnique: mocks.jurisdiction }, $transaction: async (callback: (tx: unknown) => unknown) => callback({ property: { create: mocks.property }, deal: { create: mocks.deal }, auditEvent: { create: mocks.audit } }) } }))

import { createBuyHold } from './buy-hold'

describe('createBuyHold', () => {
  beforeEach(() => {
    vi.clearAllMocks(); mocks.auth.mockResolvedValue({ userId: 'user-1', orgId: 'org-1' }); mocks.sync.mockResolvedValue({ tenant: { id: 'tenant-1' } }); mocks.strategy.mockResolvedValue(true); mocks.jurisdiction.mockResolvedValue({ id: 'jurisdiction-1' }); mocks.property.mockResolvedValue({ id: 'property-1' }); mocks.deal.mockResolvedValue({ id: 'deal-1' }); mocks.headers.mockResolvedValue(new Headers({ 'x-request-id': '00000000-0000-4000-8000-000000000512' }))
  })

  it('atomically creates property, deal, and PII-free correlated audit evidence', async () => {
    const form = new FormData()
    form.set('jurisdictionId', 'jurisdiction-1'); form.set('apn', 'sensitive-apn'); form.set('address', 'Sensitive Address'); form.set('purchasePrice', '150000'); form.set('tenantEmail', 'tenant@example.com'); form.set('notes', 'Sensitive notes')
    await createBuyHold({}, form)
    expect(mocks.audit).toHaveBeenCalledWith({ data: { tenantId: 'tenant-1', userId: 'user-1', requestId: '00000000-0000-4000-8000-000000000512', action: 'DEAL_CREATED', meta: { dealId: 'deal-1' } } })
    expect(JSON.stringify(mocks.audit.mock.calls[0][0])).not.toMatch(/sensitive-apn|Sensitive Address|150000|tenant@example.com|Sensitive notes/)
    expect(mocks.events).toHaveBeenCalledWith('deal-1'); expect(mocks.workflow).toHaveBeenCalledWith('tenant-1', 'deal-1')
  })
})
