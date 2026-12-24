import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import test from "node:test"

registerHooks({
  resolve: (path, context, next) =>
    path === "next-auth/react"
      ? {
          url: "data:text/javascript,export const getSession = () => globalThis.loadSession()",
          shortCircuit: true,
        }
      : next(path, context),
})
const { getAccessToken, resetAccessToken, setSessionForRequests } =
  await import("./access-token.ts")

let loads = 0
const session = (accessToken) => ({ user: { accessToken, expiresAt: Date.now() + 3_600_000 } })
globalThis.loadSession = async () => {
  loads++
  return session("loaded")
}

test("requests wait for the page session and load no second one", async () => {
  const early = getAccessToken()
  setSessionForRequests(session("page"))
  assert.equal(await early, "page")
  assert.equal(await getAccessToken(), "page")
  assert.equal(loads, 0)
})

test("a sign-in replaces the signed-out state at once", async () => {
  setSessionForRequests(null)
  assert.equal(await getAccessToken(), null)
  setSessionForRequests(session("signed in"))
  assert.equal(await getAccessToken(), "signed in")
  assert.equal(loads, 0)
})

test("a rejected or expired token is loaded again, once for parallel requests", async () => {
  resetAccessToken()
  assert.deepEqual(await Promise.all([getAccessToken(), getAccessToken()]), ["loaded", "loaded"])
  assert.equal(loads, 1)
  setSessionForRequests({ user: { accessToken: "old", expiresAt: Date.now() - 1 } })
  assert.equal(await getAccessToken(), "loaded")
  assert.equal(loads, 2)
})
