import config from "../config/configapi";
import imageEmpty from "../image/emptyimg.png";

// The address of a stored picture, and what an <img> shows when it cannot be loaded.
export const imgUrl = (path) => (!path ? imageEmpty : /^https?:/.test(path) ? path : `${config.API_SERVER}${path}`);
export const onImgError = ({ currentTarget }) => {
  currentTarget.onerror = null;
  currentTarget.src = imageEmpty;
};
