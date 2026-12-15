import Cookies from "js-cookie";
import { TOKEN_KEY_OWNER } from "../token_key";

// The operator working inside a customer's panel ("act as"): the customer session the owner panel
// already reads, plus a marker so that panel can say whose it is and how to leave.

const readCookie = () => {
  try {
    return JSON.parse(Cookies.get(TOKEN_KEY_OWNER) || "null");
  } catch (e) {
    return null;
  }
};

// { name } while the current customer session was opened by the operator; null otherwise.
export const actingAs = () => {
  const ck = readCookie();
  return ck && ck.actAs ? { name: ck.actAsName || "" } : null;
};

// Call from the click itself (before any await) so the browser allows the new tab. go() takes the
// act-as answer from the API and sends the tab to the customer's panel; cancel() closes it again.
export const openCustomerTab = () => {
  const tab = window.open("about:blank", "_blank");
  const go = (data) => {
    // Replaces any customer session already open in this browser; the token lasts two hours.
    Cookies.set(
      TOKEN_KEY_OWNER,
      JSON.stringify({
        token: data.token,
        apiKey: data.api_key,
        id: data.id,
        subscription_status: data.subscription_status,
        actAs: true,
        actAsName: data.name,
      }),
      { expires: 1 / 12 }
    );
    localStorage.setItem(TOKEN_KEY_OWNER, JSON.stringify(data.id));
    if (tab) {
      tab.opener = null;
      tab.location.href = "/login";
    } else {
      window.location.href = "/login";
    }
  };
  const cancel = () => tab && tab.close();
  return { go, cancel };
};

export const leaveActAs = () => {
  Cookies.remove(TOKEN_KEY_OWNER);
  localStorage.removeItem(TOKEN_KEY_OWNER);
  window.close();
  // still here when the tab was not opened by a script
  window.location.href = "/admin";
};
