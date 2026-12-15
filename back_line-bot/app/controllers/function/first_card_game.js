// import buildFullUrl from "./buildFullURL.js";
const { default: buildFullUrl } = require("./buildFullURL.js");
// const { default: buildFullUrl } = require('./function/BuildFullURL');
function createFirstCard(OwnerData, BASE_URL) {

  const buildImageUrl = (imgPath) => {
    // แปลง backslash เป็น forward slash
    const normalized = imgPath.replace(/\\/g, '/');
    return `${BASE_URL}/${normalized}`;
  };
  //   const {
  //     img_firstcard = "https://lh3.googleusercontent.com/d/1UP-0OJm5-_4EKgDQDFqokUKYpeFX5BoG",
  //     img_logo      = "https://lh3.googleusercontent.com/d/1uR65CBqFE026gBUndjMLSUporwDaxeLK",
  //     url_login     = "https://188bet.zzttyy.com/login",
  //     url_register  = "https://188bet.zzttyy.com/customer/register",
  //     buttonLogin,
  //     buttonRegis,
  //   } = OwnerData;

  //   const loginBtnImg  = buttonLogin?.img  || "https://lh3.googleusercontent.com/d/10LM00d630frqOmCYYELLwsV4TcRlENmv";
  //   const registerBtnImg = buttonRegis?.img || "https://lh3.googleusercontent.com/d/1dxI1NXLDUC84dIKhNxVIc0GsOXdodC-y";

  return {
    type: "bubble",
    size: "mega",
    hero: {
      type: "image",
      url: buildImageUrl(OwnerData.img_firstcard),   // ← ใช้รูปจาก OwnerData
      // url: "https://lh3.googleusercontent.com/d/1UP-0OJm5-_4EKgDQDFqokUKYpeFX5BoG",   // ← ใช้รูปจาก OwnerData
      size: "full",
      aspectRatio: "16:9",
      aspectMode: "cover",
      animated: true
    },
    body: {
      type: "box",
      layout: "vertical",
      spacing: "sm",
      contents: [
        {
          type: "box",
          layout: "horizontal",
          contents: [
            {
              type: "box",
              layout: "vertical",
              contents: [
                {
                  type: "text",
                  text: OwnerData.header_txt,
                  size: "md",
                  color: "#ffffff",
                  offsetBottom: "none",
                  align: "center",
                  margin: "none",
                  offsetTop: "none",
                  style: "normal",
                  offsetEnd: "none",
                  scaling: false
                }
              ],
              justifyContent: "center",
              paddingStart: "none",
              paddingAll: "md",
              margin: "none",
              paddingBottom: "none"
            }
          ],
          spacing: "none",
          paddingAll: "none"
        },
        {
          type: "box",
          layout: "horizontal",
          contents: [
            {
              type: "box",
              layout: "horizontal",
              contents: [
                {
                  type: "image",
                  url: "https://lh3.googleusercontent.com/d/1wZgf329WDXIZJKa3BXlJFmult-KfPM92",
                  margin: "none",
                  align: "center",
                  size: "xxs",
                  aspectMode: "fit",
                  gravity: "center",
                  animated: true
                },
                {
                  type: "text",
                  text: "Slide",
                  position: "absolute",
                  size: "md",
                  align: "center",
                  gravity: "center",
                  color: "#ffffff",
                  weight: "bold"
                },
                {
                  type: "image",
                  url: "https://lh3.googleusercontent.com/d/1wZgf329WDXIZJKa3BXlJFmult-KfPM92",
                  margin: "none",
                  align: "center",
                  size: "xxs",
                  aspectMode: "fit",
                  gravity: "center",
                  animated: true
                }
              ],
              spacing: "none",
              paddingBottom: "none",
              backgroundColor: "#141414",
              cornerRadius: "xxl",
              paddingStart: "md",
              paddingEnd: "md",
              borderWidth: "medium",
              borderColor: "#444444",
              justifyContent: "center",
              alignItems: "center",
              height: "35px"
            }
          ],
          spacing: "none",
          paddingBottom: "none"
        },
        {
          type: "box",
          layout: "horizontal",
          contents: [
            {
              type: "text",
              text: OwnerData.contant_txt,
              size: "xxs",
              color: "#ffffff",
              offsetBottom: "md",
              align: "center",
              margin: "none",
              offsetTop: "none",
              style: "normal",
              offsetEnd: "none",
              scaling: false,
              wrap: true,
              lineSpacing: "5px"
            }
          ],
          spacing: "md",
          paddingBottom: "none"
        },
        {
          type: "box",
          layout: "horizontal",
          contents: [
            {
              type: "box",
              layout: "horizontal",
              contents: [
                {
                  type: "image",
                  url: buildImageUrl(OwnerData.buttonLogin.img_button),    // ← ใช้รูปปุ่ม login จาก OwnerData
                  margin: "none",
                  align: "center",
                  size: "full",
                  aspectMode: "fit",
                  action: {
                    type: "uri",
                    label: "action",
                    uri: buildFullUrl(OwnerData.url_login)     // ← ใช้ url จาก OwnerData
                  },
                  gravity: "center",
                  animated: true
                }
              ],
              width: "50%"
            },
            {
              type: "box",
              layout: "horizontal",
              contents: [
                {
                  type: "image",
                  url: buildImageUrl(OwnerData.buttonRegis.img_button), // ← ใช้รูปปุ่ม register จาก OwnerData
                  margin: "none",
                  align: "center",
                  size: "full",
                  aspectMode: "fit",
                  action: {
                    type: "uri",
                    label: "action",
                    uri: buildFullUrl(OwnerData.url_register)   // ← ใช้ url จาก OwnerData
                  },
                  gravity: "center",
                  animated: true
                }
              ],
              width: "50%"
            }
          ],
          height: "50px",
          offsetEnd: "none",
          alignItems: "center",
          width: "100%",
          justifyContent: "space-between"
        }
      ],
      backgroundColor: OwnerData.theme_color,
      paddingTop: "xs",
      paddingBottom: "xs",
      paddingStart: "xl",
      paddingEnd: "xl",
      height: "215px"
    },
    styles: {
      body: { backgroundColor: "#035b96" },
      footer: { separator: false }
    }
  };
}
module.exports = { default: createFirstCard };