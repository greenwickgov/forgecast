'use strict';

/**
 * ForgeCast Template Library
 *
 * The single source of truth for every bundled starter template. Used by:
 *   - the Studio (browser): window.ForgeCastTemplates.TEMPLATES feeds the
 *     "Start from a template" gallery, grouped by category;
 *   - the Engine (node): any template missing from the scene store is
 *     (re-)seeded at boot, so upgrades add new scenes automatically.
 *
 * Works in both environments: CommonJS for node, window global for browsers.
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ForgeCastTemplates = factory();
})(typeof self !== 'undefined' ? self : this, () => {
  function L(type, geometry, extra = {}, style = {}) {
    return { type, geometry, style, ...extra };
  }
