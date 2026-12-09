import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  COORDINATOR_HOME,
  cleanCoordinatorName,
  coordinatorRedirect,
  coordinatorSignOff,
  grantAllowsBoard,
  hasCoordinatorClaim,
  isCoordinatorPath,
  normalizeCoordinatorEmail,
} from './access.ts'

describe('coordinator access', () => {
  it('allows only the Instagram board path', () => {
    assert.equal(isCoordinatorPath('/admin/instagram'), true)
    assert.equal(isCoordinatorPath('/admin/instagram/'), true)
    assert.equal(isCoordinatorPath('/admin/instagram?x=1'), true)
    assert.equal(isCoordinatorPath('/admin'), false)
    assert.equal(isCoordinatorPath('/admin/instagram/other'), false)
    assert.equal(isCoordinatorPath('/admin/instagramx'), false)
    assert.equal(isCoordinatorPath('/admin/members'), false)
    assert.equal(isCoordinatorPath(''), false)
    assert.equal(isCoordinatorPath(null), false)
  })

  it('reads the flag only when it is exactly true', () => {
    assert.equal(hasCoordinatorClaim({ neurochiro_coordinator: true }), true)
    assert.equal(hasCoordinatorClaim({ neurochiro_coordinator: 'true' }), false)
    assert.equal(hasCoordinatorClaim({}), false)
    assert.equal(hasCoordinatorClaim(null), false)
    assert.equal(hasCoordinatorClaim('neurochiro_coordinator'), false)
  })

  it('sends coordinators back to the board from any other admin page', () => {
    const meta = { neurochiro_coordinator: true }
    assert.equal(coordinatorRedirect('/admin', meta), COORDINATOR_HOME)
    assert.equal(coordinatorRedirect('/admin/money', meta), COORDINATOR_HOME)
    assert.equal(coordinatorRedirect('/admin/instagram/other', meta), COORDINATOR_HOME)
    assert.equal(coordinatorRedirect('/admin/instagram', meta), null)
    assert.equal(coordinatorRedirect('/doctor/dashboard', meta), null)
    assert.equal(coordinatorRedirect('/admin/money', {}), null)
  })

  it('needs an active grant with the board scope', () => {
    assert.equal(grantAllowsBoard({ displayName: 'Kenna', scopes: ['instagram_board'], revokedAt: null }), true)
    assert.equal(grantAllowsBoard({ displayName: 'Kenna', scopes: ['instagram_board'], revokedAt: '2026-12-09T00:00:00Z' }), false)
    assert.equal(grantAllowsBoard({ displayName: 'Kenna', scopes: [], revokedAt: null }), false)
    assert.equal(grantAllowsBoard(null), false)
  })

  it('builds a sign off with no dashes', () => {
    assert.equal(coordinatorSignOff('Kenna'), "Kenna on Dr. Ray's NeuroChiro team")
    assert.equal(coordinatorSignOff(''), "Kenna on Dr. Ray's NeuroChiro team")
    assert.equal(coordinatorSignOff(null), "Kenna on Dr. Ray's NeuroChiro team")
    const odd = coordinatorSignOff('Mary\u2014Kate\n<b>')
    assert.equal(/[\u2013\u2014]/.test(odd), false)
    assert.equal(odd.includes('<'), false)
    assert.equal(cleanCoordinatorName('  Kenna  '), 'Kenna')
  })

  it('normalizes emails', () => {
    assert.equal(normalizeCoordinatorEmail(' Kenna@NeuroChiroDirectory.com '), 'kenna@neurochirodirectory.com')
    assert.equal(normalizeCoordinatorEmail('nope'), null)
  })
})
