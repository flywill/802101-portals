# 802101 Wi-Fi portals

Static captive-portal pages for Cisco Catalyst 9800 external web authentication (EWA):

- `/consent/` — acceptable use policy with Accept / Reject (parameter map `type consent`).
- `/login/` — acceptable use policy plus username and password (parameter map `type webauth`).

The C9800 redirects an unauthenticated client to the page with
`?switch_url=<WLC login URL>&redirect=<original URL>`. The page posts `buttonClicked=4`, `redirect_url`, `err_flag=0`
(and `username`, `password`) to the WLC at `https://webauth.802101.xyz/login.html`; the controller authenticates and
redirects to the `.../success.html` page. `switch_url` is deliberately ignored so a crafted link cannot send passwords
anywhere else. Credentials never reach this site.

Accept and Sign in only work from a client on the guest WLAN behind the controller.

## Layout

```
consent/   index.html, success.html
login/     index.html, success.html
portal/    portal.js, portal.css, logo.svg (shared)
tests/     portal.test.js (node:test), check-pages.sh (form contract, CSP-safe markup)
vercel.json  security headers: no-store, CSP default-src 'self', no-referrer, nosniff
```

Pages must not contain inline scripts, styles or event handlers (the CSP blocks them).

## Test

```bash
tests/check-pages.sh
node --test tests/*.test.js
```

## Deploy

Vercel: import the repository, framework preset "Other", no build command, output directory `.` (repository root).
Any static web server works as well; send the headers listed in `vercel.json`.

## C9800 parameter map (example)

```
parameter-map type webauth PM-802101-GUEST
 type webauth
 redirect for-login https://<portal host>/login/
 redirect on-success https://<portal host>/login/success.html
 redirect portal ipv4 <portal IPv4>
```

With a single portal IP the controller generates the pre-auth ACL itself. A host with changing anycast IPs (such as
Vercel) needs a URL filter for the portal hostname in the pre-auth ACL instead, pushed to FlexConnect APs through the
flex profile.
