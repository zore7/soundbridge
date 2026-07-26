/* ============================================================
   Resources Data — 听障沟通与办事支持平台
   Placeholder module for resource data and rendering.
   ============================================================ */

/**
 * Resource data array.
 * Phase 2+ will populate with resource objects.
 * @type {Array<{id: string, title: string, description: string, category: string}>}
 */
var RESOURCES = [];

/**
 * Render resources to the given container element.
 * Placeholder — will be implemented in later phases.
 * @param {string} containerId — DOM element ID to render into
 */
function renderResources(containerId) {
  var container = document.getElementById(containerId);
  if (!container) return;

  if (RESOURCES.length === 0) {
    container.innerHTML =
      '<p class="text-center" style="color: var(--color-text-secondary); padding: var(--space-xl);">暂无资源数据。</p>';
    return;
  }

  // Phase 2+ will implement actual rendering
  container.innerHTML = "";
}
