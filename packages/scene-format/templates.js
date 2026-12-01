'use strict';

/**
 * ForgeCast Template Library — orchestrator.
 *
 * Merges the per-category template parts (templates-news, templates-boards-a/b,
 * templates-overlays-a/b) into the single TEMPLATES array that the Studio
 * gallery and the Engine seeder consume. Order is significant: news, election
 * night boards, election overlays, general.
 *
 * Works in both environments: CommonJS for node, window global for browsers
 * (each part file registers itself into window.ForgeCastTemplateParts and
 * must be loaded before this file).
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ForgeCastTemplates = factory();
})(typeof self !== 'undefined' ? self : this, () => {
  const parts =
    typeof module === 'object' && module.exports
      ? [
          require('./templates-news'),
          require('./templates-boards-a'),
          require('./templates-boards-b'),
          require('./templates-overlays-a'),
          require('./templates-overlays-b'),
          require('./templates-general'),
        ]
      : ((typeof self !== 'undefined' && self.ForgeCastTemplateParts) || []);

  const TEMPLATES = [];
  for (const part of parts) {
    if (!Array.isArray(part)) throw new Error('template part is not an array');
    TEMPLATES.push(...part);
  }

  const ids = new Set(TEMPLATES.map((t) => t.id));
  if (ids.size !== TEMPLATES.length) throw new Error('duplicate template id');

  return { TEMPLATES };
});
