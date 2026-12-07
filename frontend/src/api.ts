import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';
import { toast } from 'react-toastify';

import { ApiRoute, BACKEND_URL, HttpCode } from './const';
import { Token } from './utils';

const REQUEST_TIMEOUT = 5000;

type ApiErrorResponse = {
  error?: string;
  details?: Array<{
    property: string;
    messages: string[];
  }>;
};

const getErrorMessage = (error: AxiosError<ApiErrorResponse>): string => {
  const responseData = error.response?.data;
  const firstDetailMessage = responseData?.details?.[0]?.messages?.[0];

  if (firstDetailMessage) {
    return firstDetailMessage;
  }

  if (responseData?.error) {
    return responseData.error;
  }

  return error.message;
};

export const createAPI = (): AxiosInstance => {
  const api = axios.create({
    baseURL: BACKEND_URL,
    timeout: REQUEST_TIMEOUT,
  });

  api.interceptors.request.use(
    (config: AxiosRequestConfig) => {
      const token = Token.get();

      if (token && !config.headers?.Authorization) {
        config.headers = {
          ...config.headers,
          Authorization: `Bearer ${token}`,
        };
      }

      return config;
    }
  );

  api.interceptors.response.use(
    (response) => response,
    (error: AxiosError<ApiErrorResponse>) => {
      const isSilentAuthCheck = error.config?.method?.toLowerCase() === 'get'
        && error.config?.url === ApiRoute.Login
        && error.response?.status === HttpCode.NoAuth;

      if (!isSilentAuthCheck) {
        toast.dismiss();
        toast.warn(getErrorMessage(error));
      }

      return Promise.reject(error);
    }
  );

  return api;
};
