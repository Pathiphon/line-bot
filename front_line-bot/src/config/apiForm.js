// import axios from "axios";
// import configapi from './configapi'

// export default axios.create({
//     withCredentials: true,
//     baseURL: `${configapi.API_SERVER}`,
   
//     headers: { Accept: 'application/json', "Content-Type": "multipart/form-data" },
// });

import axios from "axios";
import configapi from './configapi';
import { TOKEN_KEY } from "./token_key";
import Cookies from "js-cookie";

  
const apiForm = axios.create({
    withCredentials: true,
    baseURL: `${configapi.API_SERVER}`,
    headers: { 
        Accept: 'application/json', 
        "Content-Type": "multipart/form-data" 
    },
});
apiForm.interceptors.request.use(
    (config) => {
      const token = Cookies.get(TOKEN_KEY);
        if (token) {
            config.headers['xaccesstoken'] = token;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// The server answers 403 when the operator token is missing or no longer valid: sign out.
apiForm.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 403) {
            Cookies.remove(TOKEN_KEY);
            localStorage.removeItem(TOKEN_KEY);
            window.location.href = '/admin';
        }
        return Promise.reject(error);
    }
);

export default apiForm;