// import axios from "axios";
// import configapi from './configapi'

// export default axios.create({
//     withCredentials: true,
//     baseURL: `${configapi.API_SERVER}`,

//     headers: { Accept: 'application/json', "Content-Type": "multipart/form-data" },
// });

import axios from "axios";
import configapi from '../configapi';
import { TOKEN_KEY_OWNER } from "../token_key";
import Cookies from "js-cookie";
import handleOwnerError from "./handleOwnerError";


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
        const rawCookie = Cookies.get(TOKEN_KEY_OWNER);

        // 2. เช็คว่ามีคุกกี้หรือไม่ (ป้องกัน Error ตอนยังไม่ Login)
        if (rawCookie) {
            try {
                // แปลง String กลับเป็น Object
                const ownerCK = JSON.parse(rawCookie);

                // 3. แนบ Header
                if (ownerCK.token) {
                    config.headers['xaccesstokenowner'] = ownerCK.token;
                }
                if (ownerCK.apiKey) {
                    config.headers['xaccesstokenownerapi'] = ownerCK.apiKey;
                }
                if (ownerCK.id) {
                    config.headers['xaccesstokenownerid'] = ownerCK.id;
                }
            } catch (error) {
                console.error("เกิดข้อผิดพลาดในการแปลงข้อมูล Cookie:", error);
            }
        }
        return config;
    },
    (error) => Promise.reject(error)
);
apiForm.interceptors.response.use((response) => response, handleOwnerError);
export default apiForm;