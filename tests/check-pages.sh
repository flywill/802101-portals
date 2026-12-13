#!/usr/bin/env bash
# Static checks for the portal pages: the form contract the C9800 expects, and CSP-safe markup.
#   tests/check-pages.sh   (from the portal root: consent/, login/, portal/, tests/)
set -uo pipefail
shopt -s nullglob
cd "$(dirname "$0")/.." || exit 1
fails=0; ok() { echo "  PASS  $*"; }; bad() { echo "  FAIL  $*"; fails=$((fails+1)); }

# has FILE FIXED-STRING MSG: PASS only if the file exists and contains the string.
has() {
  [ -f "$1" ] || { bad "$1 missing: $3"; return; }
  grep -qF -- "$2" "$1" 2>/dev/null && ok "$1: $3" || bad "$1: $3"
}
# lacks FILE ERE MSG: PASS only if grep ran and found no case-insensitive match (grep errors FAIL).
lacks() {
  [ -f "$1" ] || { bad "$1 missing: $3"; return; }
  local rc; grep -qiE -- "$2" "$1" 2>/dev/null; rc=$?
  case $rc in 1) ok "$1: $3" ;; 0) bad "$1: $3" ;; *) bad "$1: $3 (grep error $rc)" ;; esac
}
# no_inline_script FILE MSG: every <script> tag must carry a src attribute.
no_inline_script() {
  local tags rc
  tags=$(grep -oiE '<script([[:space:]][^>]*)?>' "$1" 2>/dev/null); rc=$?
  [ "$rc" -le 1 ] || { bad "$1: $2 (grep error $rc)"; return; }
  printf '%s\n' "$tags" | grep -qviE '^$|[[:space:]]src[[:space:]]*=' && bad "$1: $2" || ok "$1: $2"
}

for page in consent/index.html login/index.html; do
  [ -f "$page" ] || { bad "$page missing"; continue; }
  has "$page" '<form id="portal-form" method="post" action="https://webauth.802101.xyz/login.html">' "form posts to the WLC"
  has "$page" '<input type="hidden" name="buttonClicked" value="4">' "buttonClicked=4"
  has "$page" '<input type="hidden" name="redirect_url" value="">' "redirect_url"
  has "$page" '<input type="hidden" name="err_flag" value="0">' "err_flag=0"
  has "$page" '<p id="status" class="status" role="alert" hidden></p>' "status element"
  has "$page" '<script src="/portal/portal.js" defer></script>' "loads portal.js"
done
has login/index.html 'name="username" type="text" maxlength="63"' "username field"
has login/index.html 'name="password" type="password" maxlength="63"' "password field"
has consent/index.html '<button type="button" id="reject"' "reject is a plain button"
lacks consent/index.html 'name="(username|password)"' "no credential fields"

for f in consent/*.html login/*.html; do
  lacks "$f" '<style([[:space:]>/]|$)|(^|[[:space:]/])(style|on[a-z]+)[[:space:]]*=|javascript[[:space:]]*:' \
    "no inline style, event handler or javascript: URL"
  no_inline_script "$f" "no inline script"
done
for f in consent/success.html login/success.html portal/portal.css portal/logo.svg; do
  [ -s "$f" ] && ok "$f present" || bad "$f missing"
done
node --check portal/portal.js && ok "portal.js syntax" || bad "portal.js syntax"

printf '\nRESULT: %d failure(s)\n' "$fails"
exit $(( fails > 0 ))
