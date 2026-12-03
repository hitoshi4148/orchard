/**
 * ニュース収集など遅い API だけ直列化する。
 * 気象・病害予報は待たせない。直列にすると、収集が止まったとき気象のスピナーが終わらなくなる。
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

  function isQueuedPortalApi(url) {
    const path = portalApiPathname(url);
    return path.startsWith("/portal/api/news");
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
    if (!isPortalApiUrl(url) || !isQueuedPortalApi(url)) {
      return fetch(url, init);
    }
    return enqueue(() => fetch(url, init));
  }

  return { enqueue, fetchPortal, isPortalApiUrl };
})();

window.PortalApiQueue = PortalApiQueue;