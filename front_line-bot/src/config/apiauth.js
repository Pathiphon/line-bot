import axios from "axios";
import configapi from "./configapi";
import { TOKEN_KEY } from "./token_key";
import Cookies from "js-cookie";

const apiauth = axios.create({
  baseURL: `${configapi.API_SERVER}`,
  headers: {
    "Content-Type": "application/json",
  },
});

// request interceptor
apiauth.interceptors.request.use(
  (config) => {
    const token = Cookies.get(TOKEN_KEY);
    if (token) {
      config.headers["xaccesstoken"] = token;
      // หรือถ้าหลังบ้านใช้ Bearer:
      // config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// response interceptor
apiauth.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {

    if (error.response?.status === 403) {
      Cookies.remove(TOKEN_KEY);
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = "/admin";
    }

    return Promise.reject(error);
  }
);

export default apiauth;