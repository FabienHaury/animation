import { useCallback, useEffect, useState } from 'react';
export default function useDimensions() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [node, setNode] = useState(null);
  const containerRef = useCallback((element) => setNode(element), []);
  useEffect(() => {
    if (!node) return undefined;
    const measure = () => { const rect = node.getBoundingClientRect(); const next = { width: Math.round(rect.width), height: Math.round(rect.height) }; setSize((prev) => prev.width === next.width && prev.height === next.height ? prev : next); };
    measure();
    const observer = new ResizeObserver(measure); observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return { ...size, containerRef };
}
