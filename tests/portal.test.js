// Unit tests for portal.js: node --test tests/*.test.js   (from the portal root)
const test = require("node:test");
const assert = require("node:assert");
const Portal = require("../portal/portal.js");

const HREF = "https://www.802101.xyz/login/?switch_url=https://192.0.2.1/login.html" +
  "&ap_mac=c4:d6:66:19:ef:b0&client_mac=e4:1f:d5:9d:6f:20&wlan=802101-GUEST" +
  "&redirect=example.com/a?b=1&c=2";

test("form always posts to the WLC virtual host", () => {
  assert.strictEqual(Portal.LOGIN_URL, "https://webauth.802101.xyz/login.html");
});

test("parseQuery decodes values and skips malformed pairs", () => {
  const q = Portal.parseQuery("?switch_url=https%3A%2F%2F192.0.2.1%2Flogin.html&statusCode=4&bad&x=%E0%A4%A&n=a+b");
  assert.strictEqual(q.switch_url, "https://192.0.2.1/login.html");
  assert.strictEqual(q.statusCode, "4");
  assert.strictEqual(q.n, "a b");
  assert.ok(!("bad" in q));
  assert.ok(!("x" in q));
});

test("parseQuery handles an empty query", () => {
  assert.deepStrictEqual(Portal.parseQuery(""), {});
});

test("redirectFromHref returns the raw original URL after redirect=", () => {
  assert.strictEqual(Portal.redirectFromHref(HREF), "example.com/a?b=1&c=2");
});

test("redirectFromHref ignores redirect_url and returns empty when absent", () => {
  assert.strictEqual(Portal.redirectFromHref("https://www.802101.xyz/login/?redirect_url=x"), "");
  assert.strictEqual(Portal.redirectFromHref("https://www.802101.xyz/login/"), "");
});

test("redirectFromHref truncates to 255 characters", () => {
  const long = "https://www.802101.xyz/login/?redirect=" + "a".repeat(300);
  assert.strictEqual(Portal.redirectFromHref(long).length, 255);
});

test("statusMessage maps codes 1-5 only", () => {
  assert.match(Portal.statusMessage("4"), /Wrong username or password/);
  assert.match(Portal.statusMessage("1"), /already logged in/);
  assert.strictEqual(Portal.statusMessage("9"), "");
  assert.strictEqual(Portal.statusMessage(undefined), "");
  assert.strictEqual(Portal.statusMessage("toString"), "");
});
