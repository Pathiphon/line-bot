import React, { useState, useEffect } from "react";
import { Button, Input, Modal } from "antd";
import { ImageOptionSelect } from "../../../ui/PanelSelect";
import { useTranslation } from "react-i18next";
import OpenNotification from "../../../Toast/OpenNotification";

import config from "../../../config/configapi";
import apiForm from "../../../config/apiForm";
import apiauth from "../../../config/apiauth";
function Adduser({ isModalUser, showModalUser, getId, get_Alluser, allUser }) {
  const URL_HOST = `${config.API_SERVER}`;
  const { t } = useTranslation();
  const [msgErr1, setMsgErr1] = useState("");
  const [channel_secret, setChannel_secret] = useState("");
  const [account_name, setAccount_name] = useState("");
  const [channel_access_token, setChannel_access_token] = useState("");
  const [webhook_key, setWebhook_key] = useState("");

  const [AllButton, setAllButton] = useState([]);

  const [ownerId, setOwnerId] = useState("");

  useEffect(() => {
    get_AllButton();
    clearForm();
    if (getId != null) {
      const findone = allUser.find((obj) => {
        return obj.id === getId;
      });
      setForm(findone);
    }
  }, []);

  const setForm = (findone) => {
    setChannel_secret(findone.channel_secret);
    setAccount_name(findone.account_name);
    setChannel_access_token(findone.channel_access_token);
    setWebhook_key(findone.webhook_key);
    setOwnerId(findone.ownerId || "");
  };

  const clearForm = () => {
    setChannel_secret("");
    setAccount_name("");
    setChannel_access_token("");
    setWebhook_key("");
    setOwnerId("");
  };

  const CreateUser = async () => {
    if (channel_secret === "" || ownerId === ""||account_name==="") {
      setMsgErr1(`${t("fill_in_information_completely")}`);
      return;
    }
    setMsgErr1("");


    await apiauth
      .post(`api/line/addOwnerLine`, {
        ownerId: ownerId,
        account_name: account_name,
        channel_access_token: channel_access_token,
        channel_secret: channel_secret,
      })
      .then((res) => {
        OpenNotification({ message: `${t("finish")}`, type: 1 });
        showModalUser();
        get_Alluser();
        return res.data;
      })
      .catch((err) => {
        err.response.data.status === 400
          ? OpenNotification({
              message: `${t("there_already_this_name")}`,
              type: 3,
            })
          : OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };
  const UpdateUser = async () => {
    if (channel_secret === "" || ownerId === "") {
      setMsgErr1(`${t("fill_in_information_completely")}`);
      return;
    }
    setMsgErr1("");

    await apiauth
      .put(`api/line/updateOwnerLine`, {
        ownerId: ownerId,
        account_name: account_name,
        channel_access_token: channel_access_token,
        channel_secret: channel_secret,
        id:getId
      })
      .then((res) => {
        OpenNotification({ message: `${t("finish")}`, type: 1 });
        showModalUser();
        get_Alluser();
        return res.data;
      })
      .catch((err) => {
        err.response.data.status === 400
          ? OpenNotification({
              message: `${t("there_already_this_name")}`,
              type: 3,
            })
          : OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };

  const get_AllButton = async () => {
    await apiauth
      .get(`api/owner/allOwnerAdminSelect`)
      .then((res) => {
        const getallbtn = res.data;
        if (getallbtn.length !== 0) {
          setAllButton(getallbtn);
        }
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };

  return (
    <Modal
      title={getId === null ? `เพิ่ม LINE Channel` : `แก้ไข LINE Channel`}
      open={isModalUser}
      onOk={showModalUser}
      onCancel={showModalUser}
      width={640}
      key={0}
      footer={[
        <Button key="cancel" onClick={showModalUser}>
          {t("cancel")}
        </Button>,
        getId === null ? (
          <Button key="create" type="primary" onClick={CreateUser}>
            {t("save")}
          </Button>
        ) : (
          <Button key="update" type="primary" onClick={UpdateUser}>
            {t("save")}
          </Button>
        ),
      ]}
    >
      <div className="w-full" style={{ paddingTop: 8 }}>
        {msgErr1 ? (
          <div className="lb-auth-error" role="alert">
            {msgErr1}
          </div>
        ) : (
          <></>
        )}
        <label className="lb-field">
          <span>ชื่อบัญชีไลน์</span>
          <Input
            name="account_name"
            value={account_name}
            maxLength={20}
            onChange={(e) => setAccount_name(e.target.value)}
            placeholder="account_name"
            suffix={
              <span className="num" style={{ color: "var(--ink-400)", fontSize: 12 }}>
                {account_name.length} / 20
              </span>
            }
          />
        </label>
        <label className="lb-field">
          <span>Channel secret</span>
          <Input.TextArea
            name="channel_secret"
            rows={1}
            value={channel_secret}
            onChange={(e) => setChannel_secret(e.target.value)}
            placeholder="channel_secret"
          />
        </label>
        <label className="lb-field">
          <span>Channel access token</span>
          <Input.TextArea
            name="channel_access_token"
            rows={3}
            value={channel_access_token}
            onChange={(e) => setChannel_access_token(e.target.value)}
            placeholder="channel_access_token"
          />
        </label>
        <div className="w-full">
          <div className="w-full" style={{ marginTop: 8 }}>
            <div className="lb-field" style={{ marginBottom: 0 }}>
              <span id="owner-select-label">เจ้าของเว็บ</span>
              <ImageOptionSelect
                aria-labelledby="owner-select-label"
                placeholder="เจ้าของเว็บ"
                value={ownerId}
                onChange={(value) => setOwnerId(value)}
                items={AllButton}
                src={(item) => `${URL_HOST}${item.img_icon}`}
                alt={(item) => item.name}
                showName
              />
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default Adduser;
