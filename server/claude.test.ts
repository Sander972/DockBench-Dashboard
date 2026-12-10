import { expect, test } from 'bun:test'
import { EMAIL_RE, lastLine, loginCodeCmd, loginStartCmd, loginUrl, parseAuthStatus, parseUpdate } from './claude'

// as Claude Code 2.1.300 prints it without a TTY
const started = "Opening browser to sign in…\nIf the browser didn't open, visit: https://claude.com/cai/oauth/authorize?code=true&client_id=9d1c&state=abc\nPaste code here if prompted > "

test('loginUrl takes the link from the visit line, null without one', () => {
  expect(loginUrl(started)).toBe('https://claude.com/cai/oauth/authorize?code=true&client_id=9d1c&state=abc')
  // 2.1.335 prints the link on the line after `visit:`
  expect(loginUrl("If the browser didn't open, visit:\nhttps://claude.ai/oauth/authorize?abc&login_hint=a%40b.co\nPaste code here if prompted > ")).toBe('https://claude.ai/oauth/authorize?abc&login_hint=a%40b.co')
  expect(loginUrl('Opening browser to sign in…\n')).toBeNull()
  expect(loginUrl('visit: http://evil.example/x')).toBeNull()
})

test('lastLine is the last non-empty line, without the prompt it lands on', () => {
  expect(lastLine('Paste code here if prompted > Login failed: Request failed with status code 400\n\n')).toBe('Login failed: Request failed with status code 400')
  expect(lastLine(started)).toBe("If the browser didn't open, visit: https://claude.com/cai/oauth/authorize") // the query (OAuth state) never reaches the log
  expect(lastLine('')).toBe('')
})

test('the code goes in as an argument, not inside the shell string', () => {
  const cmd = loginCodeCmd('$(rm -rf ~)')
  expect(cmd.at(-1)).toBe('$(rm -rf ~)')
  expect(cmd[2]).not.toContain('rm -rf ~')
})

test('the email goes in as an argument, and only an email passes', () => {
  const cmd = loginStartCmd('a@b.co')
  expect(cmd.at(-1)).toBe('a@b.co')
  expect(cmd[2]).not.toContain('a@b.co')
  expect(loginStartCmd().at(-1)).toBe('')
  expect(EMAIL_RE.test('first.last+tag@example.com')).toBe(true)
  for (const bad of ['', 'nobody', '--sso@x', 'a b@c.d', 'a@b c', '@b.co']) expect(EMAIL_RE.test(bad)).toBe(false)
})

test('parseAuthStatus keeps the email and the login end, null when signed out', () => {
  expect(parseAuthStatus('{"loggedIn": true, "email": "a@b.co", "loginExpiresAt": "2027-01-08T18:19:45.967Z", "orgId": "x"}')).toEqual({ email: 'a@b.co', expiresAt: '2027-01-08T18:19:45.967Z' })
  expect(parseAuthStatus('{"loggedIn": false, "loginExpiresAt": null}')).toEqual({ email: null, expiresAt: null })
  expect(parseAuthStatus('{"email": 7, "loginExpiresAt": "soon"}')).toEqual({ email: null, expiresAt: null })
  expect(() => parseAuthStatus('error: unknown option')).toThrow()
})

test('parseUpdate reads the versions before and after', () => {
  expect(parseUpdate('2.1.335 (Claude Code)\n2.1.340 (Claude Code)\n')).toEqual({ from: '2.1.335', to: '2.1.340' })
  expect(parseUpdate('2.1.335 (Claude Code)\n2.1.335 (Claude Code)\n')).toEqual({ from: '2.1.335', to: '2.1.335' })
  expect(parseUpdate('')).toEqual({ from: '', to: '' })
})
