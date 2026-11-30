/**
 * /portal/api/* へのブラウザ fetch を直列化し、Pages Functions の同時実行負荷を抑える。
 */
const PortalApiQueue = (() => {
  let chain = Promise.resolve();

  function isPortalApiUrl(url) {
    if (typeof url !== "string" || !url) {
      return false;
    }
    return url.includes("/portal/api/");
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