import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

// Loads data from the server, and loads it again when the path changes or
// reload() is called.
export function useApi(path) {
  const [result, setResult] = useState({});
  const [reloadCount, setReloadCount] = useState(0);
  const reload = useCallback(() => setReloadCount((count) => count + 1), []);

  useEffect(() => {
    // If the path changes before the reply arrives, the old reply is ignored.
    let ignore = false;
    api(path).then(
      (data) => !ignore && setResult({ path, data }),
      (error) => !ignore && setResult({ path, error }),
    );
    return () => {
      ignore = true;
    };
  }, [path, reloadCount]);

  // Never show the previous path's data while the new path is loading.
  const { data, error } = result.path === path ? result : {};
  return { data, error, reload };
}
