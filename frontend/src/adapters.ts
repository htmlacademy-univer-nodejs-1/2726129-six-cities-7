import { BACKEND_URL, CityLocation } from './const';
import type { CityName, Comment, Location, NewOffer, Offer, Type, User } from './types/types';

export type BackendAccountType = 'regular' | 'pro';

export type BackendUser = {
  id: string;
  name: string;
  email: string;
  avatar: string;
  accountType: BackendAccountType;
};

export type BackendAuthToken = {
  token: string;
};

export type BackendOfferSummary = {
  id: string;
  title: string;
  publicationDate: string;
  city: CityName;
  previewImage: string;
  isPremium: boolean;
  isFavorite: boolean;
  rating: number;
  housingType: Type;
  price: number;
  commentCount: number;
};

export type BackendOfferDetail = BackendOfferSummary & {
  description: string;
  images: string[];
  roomCount: number;
  guestCount: number;
  amenities: string[];
  author: BackendUser;
  coordinates: Location;
};

export type BackendOffer = BackendOfferSummary & Partial<Omit<BackendOfferDetail, keyof BackendOfferSummary>>;

export type BackendComment = {
  id: string;
  text: string;
  publicationDate: string;
  rating: number;
  author: BackendUser;
};

export type BackendCreateOfferPayload = {
  title: string;
  description: string;
  city: CityName;
  previewImage: string;
  images: string[];
  isPremium: boolean;
  housingType: Type;
  roomCount: number;
  guestCount: number;
  price: number;
  amenities: string[];
  coordinates: Location;
};

export type BackendCreateUserPayload = {
  name: string;
  email: string;
  password: string;
  accountType: BackendAccountType;
};

const OFFER_IMAGE_COUNT = 6;
const EMPTY_USER: User = {
  name: '',
  email: '',
  avatarUrl: '',
  isPro: false,
};

export const resolveAssetUrl = (assetPath: string): string => {
  if (assetPath.startsWith('/upload/') || assetPath.startsWith('/static/')) {
    return `${BACKEND_URL}${assetPath}`;
  }

  return assetPath;
};

const normalizeOfferImages = (images: string[] | undefined, previewImage: string): string[] => {
  const cleanedImages = (images ?? [])
    .map((image) => image.trim())
    .filter((image) => image.length > 0)
    .slice(0, OFFER_IMAGE_COUNT);

  while (cleanedImages.length < OFFER_IMAGE_COUNT) {
    cleanedImages.push(previewImage);
  }

  return cleanedImages;
};

export const adaptUserToClient = (user: BackendUser): User => ({
  name: user.name,
  email: user.email,
  avatarUrl: resolveAssetUrl(user.avatar),
  isPro: user.accountType === 'pro',
});

export const adaptOfferToClient = (offer: BackendOffer): Offer => ({
  id: offer.id,
  title: offer.title,
  price: offer.price,
  rating: offer.rating,
  isPremium: offer.isPremium,
  isFavorite: offer.isFavorite,
  city: {
    name: offer.city,
    location: CityLocation[offer.city],
  },
  location: offer.coordinates ?? CityLocation[offer.city],
  previewImage: resolveAssetUrl(offer.previewImage),
  type: offer.housingType,
  bedrooms: offer.roomCount ?? 1,
  maxAdults: offer.guestCount ?? 1,
  description: offer.description ?? '',
  goods: offer.amenities ?? [],
  images: (offer.images ?? []).map(resolveAssetUrl),
  host: offer.author ? adaptUserToClient(offer.author) : EMPTY_USER,
});

export const adaptCommentToClient = (comment: BackendComment): Comment => ({
  id: comment.id,
  comment: comment.text,
  date: comment.publicationDate,
  rating: comment.rating,
  user: adaptUserToClient(comment.author),
});

export const adaptOfferToServer = (offer: NewOffer | Offer): BackendCreateOfferPayload => {
  const previewImage = offer.previewImage.trim();

  return {
    title: offer.title.trim(),
    description: offer.description.trim(),
    city: offer.city.name,
    previewImage,
    images: normalizeOfferImages(offer.images, previewImage),
    isPremium: offer.isPremium,
    housingType: offer.type,
    roomCount: offer.bedrooms,
    guestCount: offer.maxAdults,
    price: offer.price,
    amenities: offer.goods,
    coordinates: offer.location,
  };
};
