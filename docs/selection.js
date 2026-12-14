// A comparison retains the exact source composition, including its seed.
window.Comparison = (() => {
  const key = 'still-hours-comparison';
  function read() {
    try {
      const entries = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(entries)) return entries.filter(path=>typeof path==='string');
    } catch {}
    return [];
  }
  function save(paths) {
    try { localStorage.setItem(key, JSON.stringify([...paths])); } catch {}
  }
  function link(paths) {
    const entries = [...paths];
    return entries.length ? 'compare.html?'+new URLSearchParams({images:entries.join(',')}) : 'compare.html';
  }
  return {read,save,link};
})();
