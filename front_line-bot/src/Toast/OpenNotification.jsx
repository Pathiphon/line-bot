import { notification } from "antd";

// The owner API interceptor already explained a plan/expiry refusal in plain words;
// skip the generic error that the screen's own catch block would add right after it.
let suppressErrorsUntil = 0;
export const suppressNextErrors = (ms = 1500) => {
  suppressErrorsUntil = Date.now() + ms;
};

// description / duration are optional: a longer explanation stays on screen longer.
const OpenNotification = ({ message, type, description = "", duration = 3 }) => {
  const kind = type === 1 ? "success" : type === 2 ? "info" : type === 3 ? "warning" : "error";
  if (kind === "error" && Date.now() < suppressErrorsUntil) return;
  notification[kind]({
    message: message,
    description,
    duration,
  });
};
export default OpenNotification;
