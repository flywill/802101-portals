// Shared logic for the 802101 consent and webauth portals (Cisco C9800 external web auth).
// The WLC redirects here with ?switch_url=<WLC login URL>&redirect=<original URL>; C9800 17.18 sends nothing else
// unless "redirect append" is configured.
(function (root) {
  "use strict";

  // Fixed: switch_url is never used, so a crafted link cannot send credentials elsewhere.
  var LOGIN_URL = "https://webauth.802101.xyz/login.html";
  var REDIRECT_MAX = 255;
  var REJECT_MSG = "Without accepting the policy you cannot use this network.";
  var STATUS = {
    "1": "You are already logged in. No further action is required.",
    "2": "You are not configured to authenticate against this portal.",
    "3": "This username cannot be used right now. It may already be logged in.",
    "4": "Wrong username or password. Please try again.",
    "5": "The username and password combination is invalid. Please try again."
  };

  function parseQuery(search) {
    var out = {};
    (search || "").replace(/^\?/, "").split("&").forEach(function (pair) {
      var i = pair.indexOf("=");
      if (i < 1) return;
      var value = pair.substring(i + 1).replace(/\+/g, " ");
      try { value = decodeURIComponent(value); } catch (e) { return; }
      out[pair.substring(0, i)] = value;
    });
    return out;
  }

  // The WLC appends the original URL last without encoding it, so it may contain & and ?.
  function redirectFromHref(href) {
    var m = /[?&]redirect=/.exec(href || "");
    if (!m) return "";
    return href.substring(m.index + m[0].length).substring(0, REDIRECT_MAX);
  }

  function statusMessage(code) {
    return Object.prototype.hasOwnProperty.call(STATUS, code) ? STATUS[code] : "";
  }

  var Portal = {
    LOGIN_URL: LOGIN_URL, REJECT_MSG: REJECT_MSG,
    parseQuery: parseQuery, redirectFromHref: redirectFromHref, statusMessage: statusMessage
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = Portal;
    return;
  }

  function show(text) {
    var el = root.document.getElementById("status");
    if (!el || !text) return;
    el.textContent = text;
    el.hidden = false;
  }

  root.document.addEventListener("DOMContentLoaded", function () {
    var form = root.document.getElementById("portal-form");
    if (!form) return;
    form.action = LOGIN_URL;
    show(statusMessage(parseQuery(root.location.search).statusCode));
    form.addEventListener("submit", function () {
      form.elements.redirect_url.value = redirectFromHref(root.location.href);
      form.elements.buttonClicked.value = "4";
    });
    var reject = root.document.getElementById("reject");
    if (reject) reject.addEventListener("click", function () { show(REJECT_MSG); });
  });
})(typeof window !== "undefined" ? window : this);
