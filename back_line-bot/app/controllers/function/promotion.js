function PromotionFlex({ items, OwnerData, data, BASE_URL }) {
  const buildImageUrl = (imgPath, baseUrl) => {
    const normalized = imgPath.replace(/\\/g, '/');    
    console.log(`${baseUrl}/${normalized}`);
    
    return `${baseUrl}/${normalized}`;
  };
  const bubbles = items.map(item => {
    return {
      type: "bubble",
      body: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "box",
            layout: "vertical",
            contents: [
              {
                type: "box",
                layout: "vertical",
                contents: [
                  {
                    type: "image",
                    url: buildImageUrl(item.img_promotion, BASE_URL),
                    size: "full",
                    aspectMode: "cover",
                    aspectRatio: "1:1",
                    gravity: "top"
                  },
                  {
                    type: "box",
                    layout: "vertical",
                    contents: [
                      {
                        type: "text",
                        text: "HOT",
                        color: "#ffffff",
                        align: "center",
                        size: "xs",
                        offsetTop: "3px"
                      }
                    ],
                    position: "absolute",
                    cornerRadius: "20px",
                    offsetTop: "18px",
                    backgroundColor: "#ff334b",
                    offsetStart: "18px",
                    height: "25px",
                    width: "53px"
                  }
                ],
                paddingAll: "0px",
                height: "300px"
              }
            ],
            height: "300px"
          },
          {
            type: "box",
            layout: "vertical",
            contents: [
              // {
              //   type: "text",
              //   text: item.name_en,
              //   weight: "bold",
              //   offsetBottom: "xs",
              //   offsetTop: "none",
              //   color: "#ffffff"
              // },
              // {
              //   type: "text",
              //   text: item.name_mm,
              //   size: "xs",
              //   color: "#ffffff",
              //   offsetTop: "sm"
              // },
              // {
              //   type: "text",
              //   text: item.num,
              //   align: "end",
              //   size: "xxl",
              //   weight: "bold",
              //   offsetTop: "none",
              //   color: "#ffffff"
              // },
              {
                type: "box",
                layout: "vertical",
                contents: [
                  {
                    type: "box",
                    layout: "vertical",
                    contents: [
                      {
                        type: "button",
                        action: {
                          type: "message",
                          label: OwnerData.language === "TH" ? "รับโบนัส" : OwnerData.language === "MM" ? "ဘောနပ်ရယူရန်" : "Receive a bonus",
                          text: item.content_txt
                        },
                        offsetTop: "none",
                        margin: "none",
                        color: "#ffffff",
                        height: "sm"
                      }
                    ],
                    backgroundColor: OwnerData.theme_color,
                    cornerRadius: "lg",
                    width: "80%",
                    paddingAll: "none",
                    background: {
                      type: "linearGradient",
                      angle: "0deg",
                      startColor: "#d7d7d75c",
                      endColor: "#424242a0"
                    },
                    borderWidth: "none",
                    paddingTop: "none"
                  }
                ],
                cornerRadius: "none",
                offsetBottom: "none",
                margin: "none",
                paddingBottom: "md",
                justifyContent: "center",
                alignItems: "center",
                paddingTop: "md"
              }
            ],
            paddingTop: "lg",
            paddingStart: "lg",
            paddingEnd: "lg"
          }
        ],
        paddingAll: "0px",
        backgroundColor: OwnerData.theme_color
      }
    }
  });
  return {
    type: "flex",
    altText: data?.altText || "---",
    contents: {
      type: "carousel",
      contents: bubbles,
    }
  };
}
module.exports = { default: PromotionFlex };


