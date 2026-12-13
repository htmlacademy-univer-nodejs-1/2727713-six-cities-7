import { BACKEND_URL } from './api';
import { CityLocation } from './const';
import type { Comment, NewOffer, Offer, OfferSummary, PublicUser, User } from './types/types';

export type ApiAuthor = { id: string; name: string; avatarPath: string; type: 'regular' | 'pro' };
export type ApiUser = ApiAuthor & { email: string };
export type ApiSummary = Omit<OfferSummary, 'city'> & { city: string };
export type ApiOffer = ApiSummary & Pick<Offer, 'images' | 'description' | 'bedrooms' | 'maxAdults' | 'goods'> & { author: ApiAuthor };
export type ApiComment = { id: string; text: string; rating: number; postDate: string; author: ApiAuthor };

const imageUrl = (path: string) => new URL(path, BACKEND_URL).href;

function author(data: ApiAuthor): PublicUser {
  return { id: data.id, name: data.name, avatarUrl: imageUrl(data.avatarPath), isPro: data.type === 'pro' };
}

export function profile(data: ApiUser): User {
  return { ...author(data), email: data.email };
}

export function summary(data: ApiSummary): OfferSummary {
  return { ...data, city: { name: data.city, location: CityLocation[data.city] }, previewImage: imageUrl(data.previewImage) };
}

export function details(data: ApiOffer): Offer {
  return { ...data, ...summary(data), host: author(data.author), images: data.images.map(imageUrl) };
}

export function review(data: ApiComment): Comment {
  return { id: data.id, comment: data.text, date: data.postDate, rating: data.rating, user: author(data.author) };
}

export function offerFields({ title, description, city, previewImage, images, isPremium, type, bedrooms, maxAdults, price, goods, location, rating }: NewOffer) {
  return { title, description, city: city.name, previewImage, images, isPremium, type, bedrooms, maxAdults, price, goods, location, rating };
}
