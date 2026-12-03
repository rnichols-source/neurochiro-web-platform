import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { loginPathWithReturn, postPasswordReturnPath, safeReturnPath, unauthenticatedLoginPath } from './safe-return-path.ts'

describe('safe return paths', () => {
  it('keeps a same-site application path, including a query', () => {
    assert.equal(safeReturnPath('/doctor/apply'), '/doctor/apply')
    assert.equal(safeReturnPath('/doctor/apply?canceled=1'), '/doctor/apply?canceled=1')
    assert.equal(safeReturnPath('/doctor/apply?step=2&part=2'), '/doctor/apply?step=2&part=2')
    assert.equal(safeReturnPath('/doctor/apply?canceled=1&step=3'), '/doctor/apply?canceled=1&step=3')
    assert.equal(safeReturnPath('  /doctor/apply  '), '/doctor/apply')
  })

  it('rejects off-site and protocol-relative targets', () => {
    assert.equal(safeReturnPath('https://evil.com'), null)
    assert.equal(safeReturnPath('//evil.com'), null)
    assert.equal(safeReturnPath('///evil.com'), null)
    assert.equal(safeReturnPath('/\\evil.com'), null)
    assert.equal(safeReturnPath('/%2F%2Fevil.com'), null)
    assert.equal(safeReturnPath('/%5Cevil.com'), null)
    assert.equal(safeReturnPath('javascript:alert(1)'), null)
    assert.equal(safeReturnPath('/doctor/apply\nhttps://evil.com'), null)
    assert.equal(safeReturnPath(''), null)
    assert.equal(safeReturnPath(null), null)
  })

  it('builds a login link that comes back to the application', () => {
    assert.equal(loginPathWithReturn('/doctor/apply'), '/login?next=%2Fdoctor%2Fapply')
    assert.equal(loginPathWithReturn('/doctor/apply?step=2&part=2'), '/login?next=%2Fdoctor%2Fapply%3Fstep%3D2%26part%3D2')
    assert.equal(loginPathWithReturn('https://evil.com'), '/login?next=%2Fdoctor%2Fapply')
  })
})

describe('unauthenticatedLoginPath', () => {
  it('sends a logged-out doctor back to the videos page after login', () => {
    assert.equal(
      unauthenticatedLoginPath({ path: '/doctor/welcome-videos' }),
      '/login?next=%2Fdoctor%2Fwelcome-videos',
    )
    assert.equal(
      unauthenticatedLoginPath({ path: '/doctor/welcome-videos', search: '' }),
      '/login?next=%2Fdoctor%2Fwelcome-videos',
    )
  })
  it('keeps the original path and query, including on an expired session', () => {
    assert.equal(
      unauthenticatedLoginPath({ path: '/doctor/today', search: '?tab=requests' }),
      '/login?next=%2Fdoctor%2Ftoday%3Ftab%3Drequests',
    )
    const expired = unauthenticatedLoginPath({ path: '/doctor/welcome-videos', hadAuthCookie: true })
    assert.match(expired, /^\/login\?/)
    assert.match(expired, /next=%2Fdoctor%2Fwelcome-videos/)
    assert.match(expired, /error=session_expired/)
  })
  it('rejects an off-site return and falls back to the application', () => {
    assert.equal(
      unauthenticatedLoginPath({ path: 'https://evil.com' }),
      '/login?next=%2Fdoctor%2Fapply',
    )
  })
})

describe('postPasswordReturnPath', () => {
  it('honors a same-site next and ignores an off-site one', () => {
    assert.equal(postPasswordReturnPath({ requestedNext: '/doctor/welcome-videos' }), '/doctor/welcome-videos')
    assert.equal(
      postPasswordReturnPath({ requestedNext: 'https://evil.com', isDoctor: true, videosFinished: false }),
      '/doctor/welcome-videos',
    )
  })
  it('sends a doctor who has not finished the videos to the videos page', () => {
    assert.equal(postPasswordReturnPath({ isDoctor: true, videosFinished: false }), '/doctor/welcome-videos')
    assert.equal(postPasswordReturnPath({ isDoctor: true, videosFinished: true }), null)
    assert.equal(postPasswordReturnPath({ isDoctor: false, videosFinished: false }), null)
  })
})
