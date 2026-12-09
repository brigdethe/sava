// Share one import between React.lazy and the first-visit readiness gate.
export function createRouteLoader(loaders) {
  const pending = new Map();
  return kind => {
    if (!loaders[kind]) return Promise.resolve(null);
    if (!pending.has(kind)) pending.set(kind, Promise.resolve().then(loaders[kind]));
    return pending.get(kind);
  };
}
