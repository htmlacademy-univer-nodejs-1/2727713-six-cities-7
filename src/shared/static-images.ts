export const STATIC_IMAGE_URL_PREFIX = '/img';

const IMAGE_FILENAME = /^[a-z0-9._-]+\.(?:jpe?g|png|svg|webp|gif|avif)$/i;

export function toStaticImageUrl(reference: string): string {
  return IMAGE_FILENAME.test(reference) ? `${STATIC_IMAGE_URL_PREFIX}/${reference}` : reference;
}
