import derivatives from "../data/image-derivatives.json" with { type: "json" };

const sourceUrl = source => typeof source === "string" ? source : source?.src || "";

export function createImageAssets(manifest) {
  const candidates = entry => [...(entry?.variants || [])].sort((a, b) => a.width - b.width);

  function imageAsset(source, targetWidth = 1600) {
    const src = sourceUrl(source);
    const entry = manifest[src];
    if (!entry) return src;
    const variants = candidates(entry);
    return (variants.find(item => item.width >= targetWidth) || variants.at(-1))?.src || entry.src || src;
  }

  function responsiveImage(source, sizes = "100vw") {
    const src = sourceUrl(source);
    const entry = manifest[src];
    if (!entry) {
      const props = { src };
      if (source?.srcSet) Object.assign(props, { srcSet: source.srcSet, sizes });
      if (source?.width) props.width = source.width;
      if (source?.height) props.height = source.height;
      return props;
    }

    const props = { src: entry.src || src, width: entry.width, height: entry.height };
    const variants = candidates(entry);
    if (variants.length) {
      props.srcSet = variants.map(item => `${item.src} ${item.width}w`).join(", ");
      props.sizes = sizes;
    }
    return props;
  }

  return { imageAsset, responsiveImage };
}

export const { imageAsset, responsiveImage } = createImageAssets(derivatives);
