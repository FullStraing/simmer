// Classic content-script bootstrap: Chrome can't load content scripts as ES modules directly,
// so we import the real controller from the extension's own files (listed in web_accessible_resources).
(async () => {
  // The Simmer web app has its own UI. Only honour the opt-out on our own origins, so other pages can't disable us.
  const OWN = /^(localhost|127\.0\.0\.1|simmer-hybrid-2fdgf\.(web\.app|firebaseapp\.com))$/;
  if (OWN.test(location.hostname) && document.querySelector('meta[name="simmer-app"]')) return;
  try {
    const { start } = await import(chrome.runtime.getURL('content/main.js'));
    await start();
  } catch (error) {
    console.warn('[simmer] could not start on this page', error);
  }
})();
