import { useEffect, useState } from "react";
import catalog from "../../../docs/assets.json";
import kalaLion from "../../assets/kala-state-lion.svg";
import kalagosMenu from "../../assets/kalagos-menu.webp";

const sources: Record<string, { url: string; name: string }> = {
  "ui.kala-state-lion": { url: kalaLion, name: "Kala State Lion" },
  "ui.kalagos-menu": { url: kalagosMenu, name: "Kalagos Menu Artwork" },
};

export const registeredImages = catalog.assets.flatMap((entry) => {
  const source = sources[entry.id];
  return source ? [{ ...entry, ...source }] : [];
});

export function ImagePreview({ image }: { image: typeof registeredImages[number] }) {
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>();
  const [size, setSize] = useState<number>();
  const [viewBox, setViewBox] = useState<string>();
  const vector = image.path.endsWith(".svg");
  useEffect(() => {
    const controller = new AbortController();
    void fetch(image.url, { signal: controller.signal }).then((response) => response.blob()).then(async (blob) => {
      setSize(blob.size);
      if (vector) {
        const svg = new DOMParser().parseFromString(await blob.text(), "image/svg+xml");
        const viewBox = svg.documentElement.getAttribute("viewBox");
        if (viewBox && !controller.signal.aborted) setViewBox(viewBox);
      }
    }).catch(() => undefined);
    return () => controller.abort();
  }, [image.url, vector]);

  return (
    <section className="asset-preview" aria-label="Asset inspector">
      <header className="asset-preview-header"><h2>{image.name}</h2><span>Bundled image</span></header>
      <div className="asset-viewport asset-image">
        <img src={image.url} alt={image.name} onLoad={(event) => {
          setDimensions({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight });
        }} />
      </div>
      <dl className="asset-metrics">
        {vector ? <div><dt>SVG viewBox</dt><dd>{viewBox ?? "Reading image"}</dd></div> :
          <div><dt>Source dimensions</dt><dd>{dimensions ? `${dimensions.width} × ${dimensions.height} px` : "Reading image"}</dd></div>}
        <div><dt>File size</dt><dd>{size === undefined ? "Reading file" : `${(size / 1024).toFixed(1)} KiB`}</dd></div>
      </dl>
    </section>
  );
}
