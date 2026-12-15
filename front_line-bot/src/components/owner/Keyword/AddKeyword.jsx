import React, { useState, useEffect } from "react";
import { Modal, Switch, Button, Input } from "antd";
import { readOnly } from "../../../ui/PageToolbar";
import { useTranslation } from "react-i18next";
import OpenNotification from "../../../Toast/OpenNotification";

import ErrorMessage from "../../../Toast/ErrorMessage";
import apiauth from "../../../config/owner/apiauth";
import { TOKEN_KEY_OWNER } from "../../../config/token_key";
function AddKeyword({
  isModalKeyword,
  showModalKeyword,
  getId,
  get_AllKeyword,
  allKeyword,
}) {
  const { t } = useTranslation();
  const [msgErr1, setMsgErr1] = useState("");
  const [status, setStatus] = useState(true);
  const [keyword, setKeyword] = useState("");
  const [content, setContent] = useState("");

  const [ownerId] = useState(localStorage.getItem(TOKEN_KEY_OWNER));

  useEffect(() => {
    clearForm();
    if (getId != null) {
      const findone = allKeyword.find((obj) => {
        return obj.id === getId;
      });
      setForm(findone);
    }
  }, []);

  const setForm = (findone) => {
    setKeyword(findone.keyword);
    setContent(findone.content);
    setStatus(findone.status === 0 ? true : false);

  };

  const clearForm = () => {
    setKeyword("");
    setContent("");
    setStatus(true);

  };

  const CreateKeyword = async () => {
    if (keyword === "" || content === "") {
      setMsgErr1(`${t("fill_in_information_completely")}`);
      return;
    }
    setMsgErr1("");

    await apiauth
      .post(`api/keyword/addKeyword`, {
        ownerId:ownerId,
        content: content,
        keyword: keyword,
        status: status ? 0 : 1,
      })
      .then((res) => {
        OpenNotification({ message: `${t("finish")}`, type: 1 });
        showModalKeyword();
        get_AllKeyword();
        return res.data;
      })
      .catch((err) => {
        err.response.data.status === 409
          ? OpenNotification({
              message: `${t("keyword_already_used")}`,
              type: 3,
            })
          : OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };
  const UpdateKeyword = async () => {
    if (keyword === "" || content === "") {
      setMsgErr1(`${t("fill_in_information_completely")}`);
      return;
    }
    setMsgErr1("");

    await apiauth
      .put(`api/keyword/updateKeyword/${ownerId}/${getId}`, {
        content: content,
        keyword: keyword,
         status: status ? 0 : 1,
      })
      .then((res) => {
        OpenNotification({ message: `${t("finish")}`, type: 1 });
        showModalKeyword();
        get_AllKeyword();
        return res.data;
      })
      .catch((err) => {
        err.response.data.status === 409
          ? OpenNotification({
              message: `${t("keyword_already_used")}`,
              type: 3,
            })
          : OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };

  return (
    <Modal
      style={{
        top: 10,
      }}
      title={getId === null ? `${t("add")}` : `${t("edit")}`}
      open={isModalKeyword}
      onOk={showModalKeyword}
      onCancel={showModalKeyword}
      width={700}
      key={0}
      footer={[
        <Button key="cancel" onClick={showModalKeyword}>
          {t("cancel")}
        </Button>,
        getId === null ? (
          <Button
            key="save"
            type="primary"
            onClick={CreateKeyword}
            disabled={readOnly()}
          >
            {t("save")}
          </Button>
        ) : (
          <Button
            key="save"
            type="primary"
            onClick={UpdateKeyword}
            disabled={readOnly()}
          >
            {t("edit")}
          </Button>
        ),
      ]}
    >
      <div className="w-full" style={{ padding: "8px 0 16px" }}>
        <div
          className="flex flex-wrap gap-6"
          style={{
            padding: "8px 16px",
            background: "var(--surface-sunk)",
            border: "1px solid var(--line-soft)",
            borderRadius: 8,
          }}
        >
          <div className="w-ful flex items-center gap-3">
            <p
              style={{
                fontSize: 13,
                fontWeight: 500,
                color: "var(--ink-500)",
                margin: 0,
              }}
            >
              {t("status")}
            </p>

            <Switch
              checkedChildren={t("enable")}
              unCheckedChildren={t("disable")}
              checked={status}
              onChange={(e) => {
                setStatus(!status);
              }}
            />
          </div>
        </div>
        <div className="grid gap-4" style={{ marginTop: 16 }}>
          <div className="w-full">
            <div className="w-full justify-start">
              <p
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: "var(--ink-500)",
                  margin: "0 0 6px",
                }}
              >
                {t("keyword")}{" "}
                <span className="num" style={{ color: "var(--ink-400)" }}>
                  ({keyword.length}/50)
                </span>
              </p>
              <Input.TextArea
                name="keyword"
                rows="1"
                value={keyword}
                maxLength={50}
                onChange={(e) => setKeyword(e.target.value)}
                className="w-full"
                placeholder={t("keyword")}
              ></Input.TextArea>
            </div>
            <div className="w-full justify-start" style={{ marginTop: 16 }}>
              <p
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: "var(--ink-500)",
                  margin: "0 0 6px",
                }}
              >
                {t("reply_message")}{" "}
                <span className="num" style={{ color: "var(--ink-400)" }}>
                  ({content.length}/500)
                </span>
              </p>
              <Input.TextArea
                name="content"
                rows="10"
                value={content}
                maxLength={500}
                onChange={(e) => setContent(e.target.value)}
                className="w-full"
                placeholder={t("content")}
              ></Input.TextArea>
            </div>
          </div>
        </div>
      </div>
      {msgErr1 ? <ErrorMessage message={msgErr1} /> : <></>}
    </Modal>
  );
}

export default AddKeyword;
