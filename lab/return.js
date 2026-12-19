// Projects can be served inside the Next export or from the standalone collection.
(() => {
  const dir = new URL('../', location.href);
  const inLab = dir.pathname.endsWith('/lab/');
  const home = new URL('../', dir);
  if (inLab && new URLSearchParams(location.search).get('from') === 'en') home.pathname += 'en/';
  function fixLinks() {
    const back = document.querySelector('[data-portfolio-back]');
    if (back) back.href = (inLab ? home.href : dir.href) + '#projects';
    const contact = document.querySelector('[data-contact]');
    if (contact) contact.href = home.href + '#contact';
  }
  fixLinks();
  if (!document.querySelector('[data-contact]')) {
    new MutationObserver(fixLinks).observe(document.body, { subtree: true, childList: true });
  }
})();
