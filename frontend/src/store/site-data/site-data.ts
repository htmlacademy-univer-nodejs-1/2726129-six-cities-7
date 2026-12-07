import { createSlice } from '@reduxjs/toolkit';

import type { SiteData } from '../../types/state';
import { StoreSlice, SubmitStatus } from '../../const';
import {
  deleteOffer,
  editOffer,
  fetchComments,
  fetchFavoriteOffers,
  fetchOffer,
  fetchOffers,
  fetchPremiumOffers,
  logoutUser,
  postComment,
  postFavorite,
  postOffer,
} from '../action';

const initialState: SiteData = {
  offers: [],
  isOffersLoading: false,
  offer: null,
  isOfferLoading: false,
  favoriteOffers: [],
  isFavoriteOffersLoading: false,
  premiumOffers: [],
  comments: [],
  commentStatus: SubmitStatus.Still,
};

export const siteData = createSlice({
  name: StoreSlice.SiteData,
  initialState,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(fetchOffers.pending, (state) => {
        state.isOffersLoading = true;
      })
      .addCase(fetchOffers.fulfilled, (state, action) => {
        state.offers = action.payload;
        state.isOffersLoading = false;
      })
      .addCase(fetchOffers.rejected, (state) => {
        state.isOffersLoading = false;
      })
      .addCase(fetchFavoriteOffers.pending, (state) => {
        state.isFavoriteOffersLoading = true;
      })
      .addCase(fetchFavoriteOffers.fulfilled, (state, action) => {
        state.favoriteOffers = action.payload;
        state.isFavoriteOffersLoading = false;
      })
      .addCase(fetchFavoriteOffers.rejected, (state) => {
        state.isFavoriteOffersLoading = false;
      })
      .addCase(fetchOffer.pending, (state) => {
        state.isOfferLoading = true;
      })
      .addCase(fetchOffer.fulfilled, (state, action) => {
        state.offer = action.payload;
        state.isOfferLoading = false;
      })
      .addCase(fetchOffer.rejected, (state) => {
        state.offer = null;
        state.isOfferLoading = false;
      })
      .addCase(postOffer.fulfilled, (state, action) => {
        state.offers = [action.payload, ...state.offers];
        state.offer = action.payload;
      })
      .addCase(editOffer.fulfilled, (state, action) => {
        const updatedOffer = action.payload;
        state.offers = state.offers.map((offer) => (offer.id === updatedOffer.id ? updatedOffer : offer));
        state.favoriteOffers = state.favoriteOffers.map((offer) => (offer.id === updatedOffer.id ? updatedOffer : offer));
        state.premiumOffers = state.premiumOffers.map((offer) => (offer.id === updatedOffer.id ? updatedOffer : offer));
        state.offer = updatedOffer;
      })
      .addCase(deleteOffer.fulfilled, (state, action) => {
        const deletedOfferId = action.payload;
        state.offers = state.offers.filter((offer) => offer.id !== deletedOfferId);
        state.favoriteOffers = state.favoriteOffers.filter((offer) => offer.id !== deletedOfferId);
        state.premiumOffers = state.premiumOffers.filter((offer) => offer.id !== deletedOfferId);
        if (state.offer?.id === deletedOfferId) {
          state.offer = null;
        }
      })
      .addCase(fetchPremiumOffers.fulfilled, (state, action) => {
        state.premiumOffers = action.payload;
      })
      .addCase(fetchComments.fulfilled, (state, action) => {
        state.comments = action.payload;
      })
      .addCase(postComment.pending, (state) => {
        state.commentStatus = SubmitStatus.Pending;
      })
      .addCase(postComment.fulfilled, (state, action) => {
        state.comments = [action.payload.comment, ...state.comments];
        if (action.payload.offer) {
          const updatedOffer = action.payload.offer;
          state.offer = updatedOffer;
          state.offers = state.offers.map((offer) => (offer.id === updatedOffer.id ? updatedOffer : offer));
          state.favoriteOffers = state.favoriteOffers.map((offer) => (offer.id === updatedOffer.id ? updatedOffer : offer));
          state.premiumOffers = state.premiumOffers.map((offer) => (offer.id === updatedOffer.id ? updatedOffer : offer));
        }
        state.commentStatus = SubmitStatus.Fullfilled;
      })
      .addCase(postComment.rejected, (state) => {
        state.commentStatus = SubmitStatus.Rejected;
      })
      .addCase(postFavorite.fulfilled, (state, action) => {
        const updatedOffer = action.payload;
        state.offers = state.offers.map((offer) => (offer.id === updatedOffer.id ? updatedOffer : offer));
        state.premiumOffers = state.premiumOffers.map((offer) => (offer.id === updatedOffer.id ? updatedOffer : offer));

        if (state.offer && state.offer.id === updatedOffer.id) {
          state.offer = updatedOffer;
        }

        if (updatedOffer.isFavorite) {
          const alreadyFavorite = state.favoriteOffers.some((favoriteOffer) => favoriteOffer.id === updatedOffer.id);
          state.favoriteOffers = alreadyFavorite
            ? state.favoriteOffers.map((favoriteOffer) => (favoriteOffer.id === updatedOffer.id ? updatedOffer : favoriteOffer))
            : state.favoriteOffers.concat(updatedOffer);
        } else {
          state.favoriteOffers = state.favoriteOffers.filter((favoriteOffer) => favoriteOffer.id !== updatedOffer.id);
        }
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.favoriteOffers = [];
        state.offers = state.offers.map((offer) => ({ ...offer, isFavorite: false }));
        state.premiumOffers = state.premiumOffers.map((offer) => ({ ...offer, isFavorite: false }));
        if (state.offer) {
          state.offer = { ...state.offer, isFavorite: false };
        }
      });
  },
});
