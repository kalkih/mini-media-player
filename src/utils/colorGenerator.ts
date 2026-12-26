import { applyFilters } from '@vibrant/image';
import { BrowserImage } from '@vibrant/image-browser';
import { MMCQ } from '@vibrant/quantizer-mmcq';

const CONTRAST_RATIO = 4.5;
const COLOR_SIMILARITY_THRESHOLD = 150;

const luminance = (r: number, g: number, b: number) => {
  const a = [r, g, b].map((v) => {
    let w = v;
    w /= 255;
    return w <= 0.03928 ? w / 12.92 : ((w + 0.055) / 1.055) ** 2.4;
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
};

type RGB = [number, number, number];

const contrast = (rgb1: RGB, rgb2: RGB) => {
  const lum1 = luminance(...rgb1);
  const lum2 = luminance(...rgb2);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
};

const colorGenerator = (colors: ReturnType<typeof MMCQ>): [string, string] => {
  const [background, ...candidates] = colors.sort((a, b) => b.population - a.population);
  if (!background) return ['', ''];
  const readable = candidates.filter(color => contrast(background.rgb, color.rgb) >= CONTRAST_RATIO);
  const primary = candidates[0];
  const foreground = readable.find(color =>
    color.rgb.reduce((diff, channel, i) => diff + Math.abs(channel - primary.rgb[i]), 0) <= COLOR_SIMILARITY_THRESHOLD
  ) ?? readable[0];
  const fallback = contrast(background.rgb, [255, 255, 255]) >= CONTRAST_RATIO ? '#ffffff' : '#000000';
  return [foreground?.hex ?? fallback, background.hex];
};

const visibleColor = (r: number, g: number, b: number, a: number) => a >= 125 && !(r > 250 && g > 250 && b > 250);

export default async function colorsFromPicture(picture: HTMLImageElement) {
  const image = new BrowserImage();
  try {
    await image.load(picture);
    image.scaleDown({ quality: 5, maxDimension: 0 });
    const { data } = applyFilters(image.getImageData(), [visibleColor]);
    return colorGenerator(MMCQ(data, { colorCount: 16 }));
  } finally {
    image.remove();
  }
}
