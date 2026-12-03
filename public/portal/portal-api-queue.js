/**
 * 果樹 Pages Functions（/portal/api/*, /portal/spray/api/*）への fetch を直列化する。
 */
const PortalApiQueue = (() => {
  let chain = Promise.resolve();

  function portalApiPathname(url) {
    if (typeof url !== "string" || !url) {
      return "";
    }
    if (url.startsWith("http://") || url.startsWith("https://")) {
      try {
        return new URL(url).pathname;
      } catch {
        return url;
      }
    }
    const q = url.indexOf("?");
    return q >= 0 ? url.slice(0, q) : url;
  }

  function isPortalApiUrl(url) {
    const path = portalApiPathname(url);
    return path.startsWith("/portal/api/") || path.startsWith("/portal/spray/api/");
  }

  function enqueue(task) {
    const run = chain.then(
      () => task(),
      () => task()
    );
    chain = run.then(
      () => {},
      () => {}
    );
    return run;
  }

  function fetchPortal(url, init) {
    if (!isPortalApiUrl(url)) {
      return fetch(url, init);
    }
    return enqueue(() => fetch(url, init));
  }

  return { enqueue, fetchPortal, isPortalApiUrl };
})();

window.PortalApiQueue = PortalApiQueue;