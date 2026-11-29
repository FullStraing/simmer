// Classic content-script bootstrap: Chrome can't load content scripts as ES modules directly,
// so we import the real controller from the extension's own files (listed in web_accessible_resources).
(async () => {
  if (document.querySelector('meta[name="simmer-app"]')) return; // the Simmer web app has its own UI
  try {
    const { start } = await import(chrome.runtime.getURL('content/main.js'));
    await start();
  } catch (error) {
    console.warn('[simmer] could not start on this page', error);
  }
})();
