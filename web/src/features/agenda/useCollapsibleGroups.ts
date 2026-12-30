import { useCallback, useState } from 'react';

export function useCollapsibleGroups() {
  const [collapsedKeys, setCollapsedKeys] = useState<Set<string>>(() => new Set());

  const isExpanded = useCallback(
    (key: string) => !collapsedKeys.has(key),
    [collapsedKeys],
  );

  const toggleGroup = useCallback((key: string) => {
    setCollapsedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  const collapseAll = useCallback((keys: string[]) => {
    setCollapsedKeys(new Set(keys));
  }, []);

  const expandAll = useCallback(() => {
    setCollapsedKeys(new Set());
  }, []);

  const areAllCollapsed = useCallback(
    (keys: string[]) => keys.length > 0 && keys.every((key) => collapsedKeys.has(key)),
    [collapsedKeys],
  );

  return {
    isExpanded,
    toggleGroup,
    collapseAll,
    expandAll,
    areAllCollapsed,
  };
}
