import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import dayjs from "dayjs";
import "dayjs/locale/th";
import en_US from "antd/es/locale/en_US";
import th_TH from "antd/es/locale/th_TH";

// antd's own words (calendar, pagination, empty tables) in the panel's language. i18n: the panel's instance.
export default function usePanelLocale(i18n) {
  const { i18n: live } = useTranslation(undefined, { i18n });
  const en = live.language === "en";
  useEffect(() => {
    dayjs.locale(en ? "en" : "th");
  }, [en]);
  return en ? en_US : th_TH;
}
