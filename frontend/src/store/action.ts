import type { History } from 'history';
import type { AxiosInstance, AxiosError } from 'axios';
import { createAsyncThunk } from '@reduxjs/toolkit';

import type { UserAuth, Offer, Comment, CommentAuth, FavoriteAuth, UserRegister, NewOffer } from '../types/types';
import {
  adaptCommentToClient,
  adaptOfferToClient,
  adaptOfferToServer,
  adaptUserToClient,
  BackendAuthToken,
  BackendComment,
  BackendCreateUserPayload,
  BackendOfferDetail,
  BackendOfferSummary,
  BackendUser,
} from '../adapters';
import { ApiRoute, AppRoute, HttpCode } from '../const';
import { Token } from '../utils';

type Extra = {
  api: AxiosInstance;
  history: History;
};

export const Action = {
  FETCH_OFFERS: 'offers/fetch',
  FETCH_OFFER: 'offer/fetch',
  POST_OFFER: 'offer/post-offer',
  EDIT_OFFER: 'offer/edit-offer',
  DELETE_OFFER: 'offer/delete-offer',
  FETCH_FAVORITE_OFFERS: 'offers/fetch-favorite',
  FETCH_PREMIUM_OFFERS: 'offers/fetch-premium',
  FETCH_COMMENTS: 'offer/fetch-comments',
  POST_COMMENT: 'offer/post-comment',
  POST_FAVORITE: 'offer/post-favorite',
  LOGIN_USER: 'user/login',
  LOGOUT_USER: 'user/logout',
  FETCH_USER_STATUS: 'user/fetch-status',
  REGISTER_USER: 'user/register',
};

export const fetchOffers = createAsyncThunk<Offer[], undefined, { extra: Extra }>(
  Action.FETCH_OFFERS,
  async (_, { extra }) => {
    const { api } = extra;
    const { data } = await api.get<BackendOfferSummary[]>(ApiRoute.Offers);

    return data.map(adaptOfferToClient);
  }
);

export const fetchFavoriteOffers = createAsyncThunk<Offer[], undefined, { extra: Extra }>(
  Action.FETCH_FAVORITE_OFFERS,
  async (_, { extra }) => {
    const { api } = extra;
    const { data } = await api.get<BackendOfferSummary[]>(ApiRoute.Favorite);

    return data.map(adaptOfferToClient);
  }
);

export const fetchOffer = createAsyncThunk<Offer, Offer['id'], { extra: Extra }>(
  Action.FETCH_OFFER,
  async (id, { extra }) => {
    const { api, history } = extra;

    try {
      const { data } = await api.get<BackendOfferDetail>(`${ApiRoute.Offers}/${id}`);

      return adaptOfferToClient(data);
    } catch (error) {
      const axiosError = error as AxiosError;

      if (axiosError.response?.status === HttpCode.NotFound || axiosError.response?.status === HttpCode.BadRequest) {
        history.push(AppRoute.NotFound);
      }

      return Promise.reject(error);
    }
  }
);

export const postOffer = createAsyncThunk<Offer, NewOffer, { extra: Extra }>(
  Action.POST_OFFER,
  async (newOffer, { extra }) => {
    const { api, history } = extra;
    const { data } = await api.post<BackendOfferDetail>(ApiRoute.Offers, adaptOfferToServer(newOffer));
    const adaptedOffer = adaptOfferToClient(data);
    history.push(`${AppRoute.Property}/${adaptedOffer.id}`);

    return adaptedOffer;
  }
);

export const editOffer = createAsyncThunk<Offer, Offer, { extra: Extra }>(
  Action.EDIT_OFFER,
  async (offer, { extra }) => {
    const { api, history } = extra;
    const { data } = await api.patch<BackendOfferDetail>(
      `${ApiRoute.Offers}/${offer.id}`,
      adaptOfferToServer(offer)
    );
    const adaptedOffer = adaptOfferToClient(data);
    history.push(`${AppRoute.Property}/${adaptedOffer.id}`);

    return adaptedOffer;
  }
);

export const deleteOffer = createAsyncThunk<string, string, { extra: Extra }>(
  Action.DELETE_OFFER,
  async (id, { extra }) => {
    const { api, history } = extra;
    await api.delete(`${ApiRoute.Offers}/${id}`);
    history.push(AppRoute.Root);

    return id;
  }
);

export const fetchPremiumOffers = createAsyncThunk<Offer[], string, { extra: Extra }>(
  Action.FETCH_PREMIUM_OFFERS,
  async (cityName, { extra }) => {
    const { api } = extra;
    const { data } = await api.get<BackendOfferSummary[]>(
      `${ApiRoute.Premium}/${encodeURIComponent(cityName)}`
    );

    return data.map(adaptOfferToClient);
  }
);

export const fetchComments = createAsyncThunk<Comment[], Offer['id'], { extra: Extra }>(
  Action.FETCH_COMMENTS,
  async (id, { extra }) => {
    const { api } = extra;
    const { data } = await api.get<BackendComment[]>(`${ApiRoute.Offers}/${id}${ApiRoute.Comments}`);

    return data.map(adaptCommentToClient);
  }
);

export const fetchUserStatus = createAsyncThunk<UserAuth['email'], undefined, { extra: Extra }>(
  Action.FETCH_USER_STATUS,
  async (_, { dispatch, extra }) => {
    if (!Token.get()) {
      return Promise.reject(new Error('No auth token'));
    }

    const { api } = extra;

    try {
      const { data } = await api.get<BackendUser>(ApiRoute.Login);
      const user = adaptUserToClient(data);
      dispatch(fetchFavoriteOffers());

      return user.email;
    } catch (error) {
      const axiosError = error as AxiosError;

      if (axiosError.response?.status === HttpCode.NoAuth) {
        Token.drop();
      }

      return Promise.reject(error);
    }
  }
);

export const loginUser = createAsyncThunk<UserAuth['email'], UserAuth, { extra: Extra }>(
  Action.LOGIN_USER,
  async ({ email, password }, { dispatch, extra }) => {
    const { api, history } = extra;
    const { data } = await api.post<BackendAuthToken>(ApiRoute.Login, { email, password });

    Token.save(data.token);
    let userEmail = email.toLowerCase();
    try {
      const { data: userData } = await api.get<BackendUser>(ApiRoute.Login);
      userEmail = adaptUserToClient(userData).email;
    } catch {
      // Fall back to normalized login email if profile lookup fails.
    }

    dispatch(fetchOffers());
    dispatch(fetchFavoriteOffers());
    history.push(AppRoute.Root);

    return userEmail;
  }
);

export const logoutUser = createAsyncThunk<void, undefined, { extra: Extra }>(
  Action.LOGOUT_USER,
  async (_, { dispatch, extra }) => {
    const { api } = extra;

    try {
      await api.post(ApiRoute.Logout);
    } finally {
      Token.drop();
      dispatch(fetchOffers());
    }
  }
);

export const registerUser = createAsyncThunk<void, UserRegister, { extra: Extra }>(
  Action.REGISTER_USER,
  async ({ email, password, name, avatar, isPro }, { extra }) => {
    const { api, history } = extra;
    const payload: BackendCreateUserPayload = {
      email,
      password,
      name,
      accountType: isPro ? 'pro' : 'regular',
    };

    await api.post<BackendUser>(ApiRoute.Register, payload);

    if (avatar instanceof File && avatar.size > 0) {
      const { data: authData } = await api.post<BackendAuthToken>(ApiRoute.Login, { email, password });
      const authHeaders = { Authorization: `Bearer ${authData.token}` };
      const avatarFormData = new FormData();
      avatarFormData.append('avatar', avatar);

      try {
        await api.post(ApiRoute.Avatar, avatarFormData, { headers: authHeaders });
      } finally {
        await api.post(ApiRoute.Logout, undefined, { headers: authHeaders }).catch(() => undefined);
      }
    }

    history.push(AppRoute.Login);
  }
);

export const postComment = createAsyncThunk<
  { comment: Comment; offer: Offer | null },
  CommentAuth,
  { extra: Extra }
>(
  Action.POST_COMMENT,
  async ({ id, comment, rating }, { extra }) => {
    const { api } = extra;
    const { data } = await api.post<BackendComment>(
      `${ApiRoute.Offers}/${id}${ApiRoute.Comments}`,
      { text: comment, rating }
    );

    let updatedOffer: Offer | null = null;
    try {
      const { data: offerData } = await api.get<BackendOfferDetail>(`${ApiRoute.Offers}/${id}`);
      updatedOffer = adaptOfferToClient(offerData);
    } catch {
      // Keep existing offer state if silent rating refresh fails.
    }

    return {
      comment: adaptCommentToClient(data),
      offer: updatedOffer,
    };
  }
);

export const postFavorite = createAsyncThunk<Offer, FavoriteAuth, { extra: Extra }>(
  Action.POST_FAVORITE,
  async ({ id, status }, { extra }) => {
    const { api, history } = extra;

    try {
      const response = status === 1
        ? await api.post<BackendOfferDetail>(`${ApiRoute.Favorite}/${id}`)
        : await api.delete<BackendOfferDetail>(`${ApiRoute.Favorite}/${id}`);

      return adaptOfferToClient(response.data);
    } catch (error) {
      const axiosError = error as AxiosError;

      if (axiosError.response?.status === HttpCode.NoAuth) {
        history.push(AppRoute.Login);
      }

      return Promise.reject(error);
    }
  }
);
