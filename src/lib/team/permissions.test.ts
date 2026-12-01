import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  canEditMember,
  canGrant,
  cleanPermissions,
  inviteIsOpen,
  matchPreset,
  NO_PERMISSIONS,
  OWNER_PERMISSIONS,
  presetPermissions,
  teamHomePath,
  teamMayOpenPath,
  normalizeEmail,
  passwordProblem,
} from './permissions.ts'
import { hashInviteToken, looksLikeInviteToken, newInviteToken } from './invite-token.ts'

const owner = { isOwner: true, memberId: null, permissions: OWNER_PERMISSIONS }
const manager = { isOwner: false, memberId: 'm1', permissions: presetPermissions('office_manager') }
const frontDesk = { isOwner: false, memberId: 'm2', permissions: presetPermissions('front_desk') }

test('billing and team stay off every preset but office manager team', () => {
  assert.equal(presetPermissions('front_desk').billing, false)
  assert.equal(presetPermissions('associate').billing, false)
  assert.equal(presetPermissions('office_manager').billing, false)
  assert.equal(presetPermissions('office_manager').team, true)
  assert.equal(presetPermissions('front_desk').team, false)
  assert.deepEqual(presetPermissions('custom'), NO_PERMISSIONS)
})

test('cleanPermissions drops unknown keys and non true values', () => {
  const cleaned = cleanPermissions({ patients: 'yes', scorecard: true, admin: true, pl: true })
  assert.equal(cleaned.patients, false)
  assert.equal(cleaned.scorecard, true)
  assert.equal(cleaned.pl, true)
  assert.equal((cleaned as Record<string, boolean>).admin, undefined)
})

test('home plans need patients, P&L needs the scorecard', () => {
  const cleaned = cleanPermissions({ home_plans: true, pl: true })
  assert.equal(cleaned.home_plans, false)
  assert.equal(cleaned.pl, false)
})

test('matchPreset finds the preset or custom', () => {
  assert.equal(matchPreset(presetPermissions('associate')), 'associate')
  assert.equal(matchPreset({ ...presetPermissions('associate'), pl: true }), 'custom')
})

test('only the doctor gives billing or team', () => {
  assert.equal(canGrant(owner, OWNER_PERMISSIONS), null)
  assert.match(String(canGrant(manager, { ...presetPermissions('front_desk'), billing: true })), /Only the doctor/)
  assert.match(String(canGrant(manager, presetPermissions('office_manager'))), /Only the doctor/)
  assert.equal(canGrant(manager, presetPermissions('front_desk')), null)
})

test('a manager cannot give an area they do not have', () => {
  assert.match(String(canGrant(manager, { ...presetPermissions('front_desk'), pl: true })), /only give areas you have/)
})

test('front desk cannot manage the team', () => {
  assert.match(String(canGrant(frontDesk, presetPermissions('front_desk'))), /Only the doctor or an office manager/)
  assert.match(String(canEditMember(frontDesk, { id: 'x', permissions: NO_PERMISSIONS })), /Only the doctor or an office manager/)
})

test('a manager cannot change themself or another manager', () => {
  assert.match(String(canEditMember(manager, { id: 'm1', permissions: presetPermissions('front_desk') })), /own access/)
  assert.match(String(canEditMember(manager, { id: 'm9', permissions: presetPermissions('office_manager') })), /Only the doctor/)
  assert.equal(canEditMember(manager, { id: 'm2', permissions: presetPermissions('front_desk') }), null)
  assert.equal(canEditMember(owner, { id: 'm1', permissions: presetPermissions('office_manager') }), null)
})

test('team logins open only their areas', () => {
  const desk = presetPermissions('front_desk')
  assert.equal(teamMayOpenPath('/doctor/people', desk), true)
  assert.equal(teamMayOpenPath('/doctor/kpi', desk), true)
  assert.equal(teamMayOpenPath('/doctor/team', desk), true)
  assert.equal(teamMayOpenPath('/doctor/billing', desk), false)
  assert.equal(teamMayOpenPath('/doctor/profile', desk), false)
  assert.equal(teamMayOpenPath('/doctor/peoplex', desk), false)
  assert.equal(teamMayOpenPath('/doctor/people', NO_PERMISSIONS), false)
})

test('home path follows the first area turned on', () => {
  assert.equal(teamHomePath(presetPermissions('front_desk')), '/doctor/people')
  assert.equal(teamHomePath({ ...NO_PERMISSIONS, scorecard: true }), '/doctor/kpi')
  assert.equal(teamHomePath({ ...NO_PERMISSIONS, team: true }), '/doctor/team')
  assert.equal(teamHomePath(NO_PERMISSIONS), '/doctor/team/no-access')
})

test('invites expire and only open while invited', () => {
  const now = new Date('2026-12-01T12:00:00Z')
  assert.equal(inviteIsOpen({ status: 'invited', invite_expires_at: '2026-12-02T12:00:00Z' }, now), true)
  assert.equal(inviteIsOpen({ status: 'invited', invite_expires_at: '2026-11-30T12:00:00Z' }, now), false)
  assert.equal(inviteIsOpen({ status: 'removed', invite_expires_at: '2026-12-02T12:00:00Z' }, now), false)
  assert.equal(inviteIsOpen({ status: 'invited', invite_expires_at: null }, now), false)
})

test('invite tokens are random and only the hash is kept', () => {
  const a = newInviteToken()
  const b = newInviteToken()
  assert.notEqual(a.token, b.token)
  assert.equal(a.hash, hashInviteToken(a.token))
  assert.equal(looksLikeInviteToken(a.token), true)
  assert.equal(looksLikeInviteToken('short'), false)
})

test('email and password checks', () => {
  assert.equal(normalizeEmail('  Amy@Office.COM '), 'amy@office.com')
  assert.equal(normalizeEmail('nope'), null)
  assert.equal(passwordProblem('short'), 'Use at least 10 characters.')
  assert.equal(passwordProblem('long enough pass'), null)
})
