(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Tawam = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function round1(n) {
    return (Math.round(n * 10) / 10).toString().replace(/\.0$/, '');
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return '—';
    if (bytes < 1024) return Math.round(bytes) + ' بايت';
    var kb = bytes / 1024;
    if (kb < 1024) return round1(kb) + ' ك.ب';
    var mb = kb / 1024;
    if (mb < 1024) return round1(mb) + ' م.ب';
    return round1(mb / 1024) + ' ج.ب';
  }

  // Two files can only be identical if they are the same size, so size is the cheap first sieve.
  function groupBySize(entries) {
    var bySize = {};
    (entries || []).forEach(function (entry) {
      if (!entry || typeof entry.size !== 'number') return;
      var key = String(entry.size);
      if (!bySize[key]) bySize[key] = [];
      bySize[key].push(entry);
    });
    return Object.keys(bySize)
      .map(Number)
      .filter(function (size) { return bySize[String(size)].length > 1; })
      .sort(function (a, b) { return b - a; })
      .map(function (size) { return { size: size, entries: bySize[String(size)] }; });
  }

  // Same size and same fingerprint: the same file twice.
  function groupByHash(entries) {
    var byKey = {};
    (entries || []).forEach(function (entry) {
      if (!entry || !entry.hash) return;
      var key = entry.hash + '@' + entry.size;
      if (!byKey[key]) byKey[key] = { hash: entry.hash, size: entry.size, entries: [] };
      byKey[key].entries.push(entry);
    });
    return Object.keys(byKey)
      .map(function (key) { return byKey[key]; })
      .filter(function (group) { return group.entries.length > 1; });
  }

  function wastedBytes(groups) {
    return (groups || []).reduce(function (sum, group) {
      return sum + (group.size || 0) * (group.entries.length - 1);
    }, 0);
  }

  function duplicateCount(groups) {
    return (groups || []).reduce(function (sum, group) {
      return sum + group.entries.length - 1;
    }, 0);
  }

  // Size first, then fingerprint only for the files that share a size.
  function findDuplicates(entries) {
    var list = entries || [];
    var sized = groupBySize(list);
    var candidates = sized.reduce(function (sum, group) { return sum + group.entries.length; }, 0);
    var groups = [];
    sized.forEach(function (group) {
      groupByHash(group.entries).forEach(function (found) { groups.push(found); });
    });
    groups.sort(function (a, b) {
      return (b.size * (b.entries.length - 1)) - (a.size * (a.entries.length - 1));
    });
    return {
      scanned: list.length,
      candidates: candidates,
      groups: groups,
      wasted: wastedBytes(groups),
      duplicates: duplicateCount(groups)
    };
  }

  // Which copy to keep: the shallowest path, then the shortest name, then alphabetical.
  function keepIndex(group) {
    var entries = (group && group.entries) || [];
    if (!entries.length) return -1;
    var best = 0;
    for (var i = 1; i < entries.length; i += 1) {
      var a = String(entries[i].path || '');
      var b = String(entries[best].path || '');
      var depthA = a.split(/[\\/]/).length;
      var depthB = b.split(/[\\/]/).length;
      if (depthA < depthB || (depthA === depthB && (a.length < b.length || (a.length === b.length && a < b)))) {
        best = i;
      }
    }
    return best;
  }

  function shortHash(hash) {
    var text = String(hash || '');
    return text ? text.slice(0, 10) : '—';
  }

  function toHex(buffer) {
    var bytes = new Uint8Array(buffer);
    var out = '';
    for (var i = 0; i < bytes.length; i += 1) {
      out += bytes[i].toString(16).padStart(2, '0');
    }
    return out;
  }

  return {
    formatBytes: formatBytes,
    groupBySize: groupBySize,
    groupByHash: groupByHash,
    wastedBytes: wastedBytes,
    duplicateCount: duplicateCount,
    findDuplicates: findDuplicates,
    keepIndex: keepIndex,
    shortHash: shortHash,
    toHex: toHex
  };
});
