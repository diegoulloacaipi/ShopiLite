export const maxImageBytes = 5 * 1024 * 1024;
export const imageOptions = {
  product: { size: 1600, quality: 82 },
  logo: { size: 768, quality: 92 },
  background: { size: 1920, quality: 82 },
};
export type ImageKind = keyof typeof imageOptions;
