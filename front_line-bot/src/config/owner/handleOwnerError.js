import { notification } from "antd";
import Cookies from "js-cookie";
import { TOKEN_KEY_OWNER } from "../token_key";
import { suppressNextErrors } from "../../Toast/OpenNotification";
import { actingAs } from "./actAs";

const th = () => !(localStorage.getItem("i18nextLngAdmin") || "th").startsWith("en");

// Shared response handling for the owner API clients.
// Plan and expiry refusals are explained; only a real auth failure signs the customer out.
export default function handleOwnerError(error) {
  const status = error.response?.status;
  const code = error.response?.data?.code;

  if (status === 406 && code === "SUBSCRIPTION_EXPIRED") {
    suppressNextErrors();
    notification.warning({
      key: "lb-expired",
      message: th() ? "แพ็กหมดอายุแล้ว ต่ออายุก่อนจึงจะแก้ไขได้" : "Your plan has expired. Renew to make changes.",
      duration: 4,
    });
  } else if (status === 403 && code === "PLAN_FEATURE_OFF") {
    suppressNextErrors();
    notification.warning({
      key: "lb-feature",
      message: th() ? "ฟีเจอร์นี้ไม่รวมในแพ็กปัจจุบัน" : "This feature isn't in your current plan.",
      duration: 4,
    });
  } else if (status === 403) {
    // An operator's two-hour pass into this panel ran out: back to the admin side, not the customer login.
    const back = actingAs() ? "/admin" : "/login";
    Cookies.remove(TOKEN_KEY_OWNER);
    localStorage.removeItem(TOKEN_KEY_OWNER);
    window.location.href = back;
  }
  return Promise.reject(error);
}
