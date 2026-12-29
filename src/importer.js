/**
 * Crow Scrapper (by @mhrshadfm) — import dialog for Excel (.xlsx) and CSV files.
 * Shared by the in-page Instagram panel (content script) and the extension page (popup / full view).
 *
 * Flow: pickFiles() → readFiles() (Core.parseImportFile) → openPreview() shows what was found
 * (columns matched, a preview of the rows, rows skipped and why) and lets the user add the rows to
 * the list or replace the list. Nothing is saved until "Import" is pressed.
 */
(function (root) {
  'use strict';

  const ACCEPT = [
    '.xlsx', '.xlsm', '.csv', '.tsv', '.txt',
    'text/csv',
    'text/tab-separated-values',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel.sheet.macroEnabled.12'
  ].join(',');
  const MAX_FILE_BYTES = 40 * 1024 * 1024;
  const PREVIEW_ROWS = 8;

  let openInstance = null;

  function el(doc, tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function plural(n, word, many) {
    return `${Number(n).toLocaleString('en-US')} ${n === 1 ? word : many || `${word}s`}`;
  }

  function formatBytes(n) {
    if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
    if (n >= 1024) return `${Math.round(n / 1024)} KB`;
    return `${n} B`;
  }

  /**
   * Opens the browser's file chooser. Must be called from a click handler.
   * @param {Document} doc
   * @param {{ multiple?: boolean }} [options]
   * @returns {Promise<File[]>} the chosen files ([] when cancelled)
   */
  function pickFiles(doc, options) {
    const d = doc || root.document;
    const input = d.createElement('input');
    input.type = 'file';
    input.accept = ACCEPT;
    input.multiple = !(options && options.multiple === false);
    input.style.cssText = 'position:fixed;left:-9999px;width:1px;height:1px;opacity:0;';
    (d.body || d.documentElement).appendChild(input);
    return new Promise((resolve) => {
      let done = false;
      const finish = (files) => {
        if (done) return;
        done = true;
        input.remove();
        resolve(files);
      };
      input.addEventListener('change', () => finish(Array.from(input.files || [])));
      input.addEventListener('cancel', () => finish([]));
      input.click();
    });
  }

  /**
   * Reads and parses the chosen files.
   * @param {File[]} files
   * @param {object} Core InstaScraperCore
   * @returns {Promise<object[]>} one Core.parseImportFile() result per file (+ size)
   */
  async function readFiles(files, Core) {
    const importedAt = new Date().toISOString();
    const results = [];
    for (const file of Array.from(files || [])) {
      const name = String((file && file.name) || 'imported file');
      if (file && file.size > MAX_FILE_BYTES) {
        results.push({ ok: false, fileName: name, size: file.size, error: `The file is ${formatBytes(file.size)} — files up to 40 MB can be imported.`, profiles: [], skipped: [], columns: [], missingColumns: [] });
        continue;
      }
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        // Let the page paint between big files.
        await new Promise((r) => setTimeout(r, 0));
        const res = Core.parseImportFile(bytes, name, { importedAt });
        results.push({ ...res, size: file.size });
      } catch (err) {
        results.push({ ok: false, fileName: name, size: file && file.size, error: (err && err.message) || String(err), profiles: [], skipped: [], columns: [], missingColumns: [] });
      }
    }
    return results;
  }

  function hasFiles(e) {
    const types = e && e.dataTransfer && e.dataTransfer.types;
    return Boolean(types && Array.from(types).includes('Files'));
  }

  /**
   * Lets files be dropped on an element. The element gets the class "crow-im-dragging" while a
   * file is dragged over it.
   * @param {HTMLElement} target
   * @param {(files: File[]) => void} onFiles
   * @returns {() => void} detach
   */
  function attachDropZone(target, onFiles) {
    if (!target) return () => {};
    let depth = 0;
    const enter = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth++;
      target.classList.add('crow-im-dragging');
    };
    const over = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    };
    const leave = (e) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) target.classList.remove('crow-im-dragging');
    };
    const drop = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.stopPropagation();
      depth = 0;
      target.classList.remove('crow-im-dragging');
      const files = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
      if (files.length > 0) onFiles(files);
    };
    target.addEventListener('dragenter', enter);
    target.addEventListener('dragover', over);
    target.addEventListener('dragleave', leave);
    target.addEventListener('drop', drop);
    return () => {
      target.removeEventListener('dragenter', enter);
      target.removeEventListener('dragover', over);
      target.removeEventListener('dragleave', leave);
      target.removeEventListener('drop', drop);
    };
  }

  /**
   * Shows what the files contain and asks how to import them.
   * @param {{
   *   doc?: Document,
   *   Core: object,
   *   existing: object[],
   *   results: object[],
   *   onConfirm: (choice: { mode: 'merge'|'replace', overwrite: boolean, profiles: object[] }) => Promise<any>|any,
   *   onPickOther?: () => void
   * }} options
   * @returns {{ close: () => void }}
   */
  function openPreview(options) {
    const opts = options || {};
    const doc = opts.doc || root.document;
    const Core = opts.Core || root.InstaScraperCore;
    if (!doc || !Core) return { close() {} };
    if (openInstance) openInstance.close();

    const existing = Core.deduplicateProfiles(Array.isArray(opts.existing) ? opts.existing : []);
    const results = Array.isArray(opts.results) ? opts.results : [];
    const okResults = results.filter((r) => r && r.ok);
    // Later files win for the same username (like scraping twice).
    const profiles = Core.combineImportedProfiles(okResults.flatMap((r) => r.profiles || []));
    const existingKeys = new Set(existing.map((p) => Core.normalizeUsernameKey(p.username)));

    let refreshSummary = null;
    const overlay = el(doc, 'div', 'crow-ed-overlay crow-im-overlay');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Import profiles from a file');
    const dialog = el(doc, 'div', 'crow-ed-dialog crow-im-dialog');
    overlay.appendChild(dialog);

    // ---------- header
    const head = el(doc, 'div', 'crow-ed-head');
    const icon = el(doc, 'div', 'crow-ed-avatar crow-im-icon');
    icon.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>';
    const titleWrap = el(doc, 'div', 'crow-ed-titlewrap');
    titleWrap.append(
      el(doc, 'h3', 'crow-ed-title', 'Import profiles'),
      el(doc, 'p', 'crow-ed-subtitle', 'From Excel (.xlsx) or CSV — another computer\'s export, a teammate\'s list or a Google Sheet download.')
    );
    const closeX = el(doc, 'button', 'crow-ed-x', '×');
    closeX.type = 'button';
    closeX.setAttribute('aria-label', 'Close');
    head.append(icon, titleWrap, closeX);
    dialog.appendChild(head);

    const body = el(doc, 'div', 'crow-ed-body crow-im-body');
    dialog.appendChild(body);

    // ---------- one line per file
    const fileList = el(doc, 'div', 'crow-im-files');
    results.forEach((r) => {
      const item = el(doc, 'div', `crow-im-file ${r.ok ? '' : 'crow-im-file-error'}`.trim());
      const top = el(doc, 'div', 'crow-im-file-top');
      const name = el(doc, 'span', 'crow-im-file-name', r.fileName || 'file');
      name.title = r.fileName || '';
      top.appendChild(name);
      const meta = [];
      if (r.kind) meta.push(r.kind === 'xlsx' ? 'Excel' : 'CSV');
      if (r.kind === 'xlsx' && r.sheetName) meta.push(`sheet "${r.sheetName}"`);
      if (r.size) meta.push(formatBytes(r.size));
      if (meta.length) top.appendChild(el(doc, 'span', 'crow-im-file-meta', meta.join(' · ')));
      item.appendChild(top);
      if (!r.ok) {
        item.appendChild(el(doc, 'div', 'crow-im-file-msg', r.error || 'This file could not be read.'));
      } else {
        const parts = [plural((r.profiles || []).length, 'profile')];
        if (r.duplicatesInFile > 0) parts.push(`${plural(r.duplicatesInFile, 'duplicate row')} merged`);
        if (r.headerless) parts.push('no header row — read as a list of usernames');
        item.appendChild(el(doc, 'div', 'crow-im-file-msg', parts.join(' · ')));
        if ((r.skipped || []).length > 0) {
          const det = el(doc, 'details', 'crow-im-skipped');
          det.appendChild(el(doc, 'summary', '', `${plural(r.skipped.length, 'row')} skipped`));
          const ul = el(doc, 'ul');
          r.skipped.slice(0, 50).forEach((s) => ul.appendChild(el(doc, 'li', '', `Row ${s.row}: ${s.reason}`)));
          if (r.skipped.length > 50) ul.appendChild(el(doc, 'li', '', `… and ${r.skipped.length - 50} more`));
          det.appendChild(ul);
          item.appendChild(det);
        }
      }
      fileList.appendChild(item);
    });
    body.appendChild(fileList);

    if (okResults.length > 0) {
      // ---------- columns matched
      const found = new Set(okResults.flatMap((r) => r.columns || []));
      const cols = el(doc, 'div', 'crow-im-cols');
      cols.appendChild(el(doc, 'span', 'crow-im-cols-label', 'Columns found'));
      (Core.IMPORT_FIELDS || []).forEach((f) => {
        const on = found.has(f);
        const chip = el(doc, 'span', `crow-im-col ${on ? 'crow-im-col-on' : 'crow-im-col-off'}`, `${on ? '✓' : '–'} ${Core.IMPORT_FIELD_LABELS[f] || f}`);
        chip.title = on ? 'Read from the file' : 'Not in the file — left empty (ER / V.R. / Likes per comment are worked out from the counts when possible).';
        cols.appendChild(chip);
      });
      body.appendChild(cols);

      // ---------- preview table
      if (profiles.length > 0) {
        const wrap = el(doc, 'div', 'crow-ed-table-wrap crow-im-table-wrap');
        const table = el(doc, 'table', 'crow-ed-table crow-im-table');
        const thead = el(doc, 'thead');
        const hr = el(doc, 'tr');
        ['USERNAME', 'Follower', 'ER', 'V.R.', 'AV VIEW', 'AV LIKE', 'AV COMM.', 'Price/REEL', 'ID/Phone', ''].forEach((h) => hr.appendChild(el(doc, 'th', '', h)));
        thead.appendChild(hr);
        const tbody = el(doc, 'tbody');
        profiles.slice(0, PREVIEW_ROWS).forEach((p) => {
          const tr = el(doc, 'tr');
          const inList = existingKeys.has(Core.normalizeUsernameKey(p.username));
          const num = (v) => (Number(v) > 0 ? Core.formatNumberWithCommas(v) : '—');
          [
            `@${p.username}`,
            num(p.followers),
            Number(p.er) > 0 ? p.erFormatted : '—',
            Number(p.vr) > 0 ? p.vrFormatted : '—',
            Number(p.avgViews) > 0 ? (p.avgViewsFormatted || Core.formatCompactCount(p.avgViews)) : '—',
            num(p.avgLikes),
            num(p.avgComments),
            p.pricePerReel || '—',
            p.contactInfo || '—'
          ].forEach((v, i) => tr.appendChild(el(doc, 'td', i === 0 ? 'crow-im-user' : '', v)));
          const tagTd = el(doc, 'td');
          tagTd.appendChild(el(doc, 'span', `crow-im-tag ${inList ? 'crow-im-tag-old' : 'crow-im-tag-new'}`, inList ? 'in list' : 'new'));
          tr.appendChild(tagTd);
          tbody.appendChild(tr);
        });
        table.append(thead, tbody);
        wrap.appendChild(table);
        body.appendChild(wrap);
        if (profiles.length > PREVIEW_ROWS) {
          body.appendChild(el(doc, 'p', 'crow-ed-note', `Showing ${PREVIEW_ROWS} of ${plural(profiles.length, 'profile')}.`));
        }
      }

      // ---------- options
      const optionsBox = el(doc, 'div', 'crow-im-options');
      const name = `crow-im-mode-${Date.now()}`;
      const radio = (value, label, hint, checked) => {
        const wrap = el(doc, 'label', 'crow-im-radio');
        const input = el(doc, 'input');
        input.type = 'radio';
        input.name = name;
        input.value = value;
        input.checked = checked;
        const text = el(doc, 'span', 'crow-im-radio-text');
        text.append(el(doc, 'strong', '', label), el(doc, 'span', '', hint));
        wrap.append(input, text);
        optionsBox.appendChild(wrap);
        return input;
      };
      const mergeRadio = radio('merge', 'Add to my list', 'New usernames are added. Rows you already have keep their numbers; an empty Price/REEL or ID/Phone is filled from the file.', true);
      const overwriteWrap = el(doc, 'label', 'crow-im-check');
      const overwriteBox = el(doc, 'input');
      overwriteBox.type = 'checkbox';
      overwriteWrap.append(overwriteBox, el(doc, 'span', '', 'Use the file\'s numbers for usernames already in my list'));
      optionsBox.appendChild(overwriteWrap);
      const replaceRadio = radio('replace', 'Replace my list', `The ${plural(existing.length, 'row')} in your list now ${existing.length === 1 ? 'is' : 'are'} removed and the list becomes the file.`, false);
      if (existing.length === 0) {
        replaceRadio.closest('label').classList.add('crow-im-disabled');
        replaceRadio.disabled = true;
      }
      body.appendChild(optionsBox);

      const summary = el(doc, 'p', 'crow-im-summary');
      body.appendChild(summary);

      refreshSummary = function () {
        const mode = replaceRadio.checked ? 'replace' : 'merge';
        overwriteBox.disabled = mode === 'replace';
        overwriteWrap.classList.toggle('crow-im-disabled', mode === 'replace');
        const plan = Core.mergeImportedProfiles(existing, profiles, { mode, overwrite: overwriteBox.checked });
        summary.classList.toggle('crow-im-summary-warn', mode === 'replace' && existing.length > 0);
        if (mode === 'replace') {
          summary.textContent = `Your list will have ${plural(plan.total, 'profile')} — the ${plural(plan.removed, 'current row')} will be removed.`;
        } else {
          const bits = [`Adds ${plural(plan.added, 'new profile')}`];
          if (plan.updated) bits.push(`updates ${plural(plan.updated, 'row')}`);
          if (plan.unchanged) bits.push(`leaves ${plural(plan.unchanged, 'row')} already in your list as ${plan.unchanged === 1 ? 'it is' : 'they are'}`);
          summary.textContent = `${bits.join(', ')}. Your list will have ${plural(plan.total, 'profile')}.`;
        }
        importBtn.disabled = profiles.length === 0 || (mode === 'merge' && plan.added + plan.updated === 0);
        importBtn.textContent = mode === 'replace' ? `Replace with ${plural(profiles.length, 'profile')}` : `Import ${plural(plan.added + plan.updated, 'profile')}`;
        if (mode === 'merge' && plan.added + plan.updated === 0 && profiles.length > 0) {
          importBtn.textContent = 'Nothing new to import';
        }
      };
      [mergeRadio, replaceRadio, overwriteBox].forEach((input) => input.addEventListener('change', () => refreshSummary()));
    }

    // ---------- footer
    const errorLine = el(doc, 'p', 'crow-ed-error');
    errorLine.hidden = true;
    dialog.appendChild(errorLine);
    const foot = el(doc, 'div', 'crow-ed-foot');
    const left = el(doc, 'div', 'crow-ed-foot-left');
    const right = el(doc, 'div', 'crow-ed-foot-right');
    if (typeof opts.onPickOther === 'function') {
      const other = el(doc, 'button', 'crow-ed-btn crow-ed-btn-ghost', okResults.length ? 'Choose other file…' : 'Choose a file…');
      other.type = 'button';
      other.addEventListener('click', () => {
        close();
        opts.onPickOther();
      });
      left.appendChild(other);
    }
    const cancelBtn = el(doc, 'button', 'crow-ed-btn crow-ed-btn-ghost', okResults.length ? 'Cancel' : 'Close');
    cancelBtn.type = 'button';
    const importBtn = el(doc, 'button', 'crow-ed-btn crow-ed-btn-primary', 'Import');
    importBtn.type = 'button';
    importBtn.hidden = okResults.length === 0;
    importBtn.disabled = profiles.length === 0;
    right.append(cancelBtn, importBtn);
    foot.append(left, right);
    dialog.appendChild(foot);
    if (refreshSummary) refreshSummary();

    async function confirmImport() {
      if (importBtn.disabled || importBtn.hidden) return;
      const replace = dialog.querySelector('input[type="radio"][value="replace"]');
      const overwrite = dialog.querySelector('.crow-im-check input');
      const choice = {
        mode: replace && replace.checked ? 'replace' : 'merge',
        overwrite: Boolean(overwrite && overwrite.checked && !(replace && replace.checked)),
        profiles
      };
      importBtn.disabled = true;
      importBtn.textContent = 'Importing…';
      try {
        await opts.onConfirm(choice);
        close();
      } catch (err) {
        errorLine.hidden = false;
        errorLine.textContent = (err && err.message) || String(err);
        importBtn.disabled = false;
        importBtn.textContent = 'Try again';
      }
    }

    function onKey(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    }

    function close() {
      doc.removeEventListener('keydown', onKey, true);
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (openInstance && openInstance.overlay === overlay) openInstance = null;
    }

    closeX.addEventListener('click', close);
    cancelBtn.addEventListener('click', close);
    importBtn.addEventListener('click', confirmImport);
    overlay.addEventListener('mousedown', (e) => {
      if (e.target === overlay) close();
    });
    // Keep Instagram's own shortcuts / SPA handlers from seeing clicks and keys inside the dialog.
    ['keydown', 'keyup', 'keypress', 'click'].forEach((type) => {
      dialog.addEventListener(type, (e) => {
        if (!(type === 'keydown' && e.key === 'Escape')) e.stopPropagation();
      });
    });
    doc.addEventListener('keydown', onKey, true);
    (doc.body || doc.documentElement).appendChild(overlay);
    setTimeout(() => {
      try {
        (importBtn.hidden ? cancelBtn : importBtn).focus();
      } catch (_err) {
        // ignore
      }
    }, 0);

    openInstance = { overlay, close };
    return { close };
  }

  /**
   * The whole flow for already chosen files: read → preview → save.
   * @param {{ doc?: Document, Core: object, files: File[], getExisting: () => Promise<object[]>,
   *   save: (choice: object) => Promise<any>, onPickOther?: () => void, onBusy?: (busy: boolean) => void }} options
   */
  async function importFiles(options) {
    const o = options || {};
    const Core = o.Core || root.InstaScraperCore;
    if (!o.files || o.files.length === 0) return null;
    if (typeof o.onBusy === 'function') o.onBusy(true);
    let results;
    let existing;
    try {
      [results, existing] = await Promise.all([readFiles(o.files, Core), o.getExisting()]);
    } finally {
      if (typeof o.onBusy === 'function') o.onBusy(false);
    }
    return openPreview({
      doc: o.doc,
      Core,
      existing,
      results,
      onPickOther: o.onPickOther,
      onConfirm: o.save
    });
  }

  const api = { ACCEPT, pickFiles, readFiles, attachDropZone, openPreview, importFiles };
  root.CrowImporter = api;
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof self !== 'undefined' ? self : this);
