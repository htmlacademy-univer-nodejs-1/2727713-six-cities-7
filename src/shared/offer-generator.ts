import { Good, Offer, OfferType } from './types/index.js';

export type OfferTemplate = Pick<Offer, 'title' | 'description' | 'city' | 'location' | 'images' | 'author'>;

function randomInteger(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function sample<T>(items: T[]): T {
  return items[randomInteger(0, items.length - 1)];
}

export function generateOfferRow(templates: OfferTemplate[]): string {
  const { title, description, city, location, images } = sample(templates);
  const { author } = sample(templates);
  const goods = Object.values(Good);
  const selectedGoods = goods.filter(() => Math.random() < 0.5);
  const weekInMilliseconds = 7 * 24 * 60 * 60 * 1000;

  return [
    title, description, new Date(Date.now() - randomInteger(0, weekInMilliseconds)).toISOString(),
    city, sample(images), images.join(';'), Math.random() < 0.5, Math.random() < 0.5,
    randomInteger(10, 50) / 10, sample(Object.values(OfferType)), randomInteger(1, 8),
    randomInteger(1, 10), randomInteger(100, 100000),
    selectedGoods.length ? selectedGoods.join(';') : sample(goods),
    author.name, author.email, author.avatarPath, author.type,
    `${location.latitude};${location.longitude}`,
  ].join('\t');
}
