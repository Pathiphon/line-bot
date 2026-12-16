import React, { useEffect, useState } from "react";
import apiauth from "../../../config/apiauth";
import Swal from "sweetalert2";
import config from "../../../config/configapi";
import imageEmpty from "../../../image/emptyimg.png";
import { Button, Input } from "antd";
import Table from "../../../ui/SkTable";
import {
  CopyOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import OpenNotification from "../../../Toast/OpenNotification";
import copyText from "../../../ui/copyText";
import { useTranslation } from "react-i18next";
import { LazyLoadImage } from "react-lazy-load-image-component";
import Adduser from "./Adduser";
import PageToolbar from "../../../ui/PageToolbar";
export default function Line_Token() {
  const { t } = useTranslation();
  const URL_HOST = `${config.API_SERVER}`;
  const [allUser, setAllUser] = useState([]);
  const [allUserBackup, setAllUserBackup] = useState([]);
  const [loading, setLoading] = useState(true);
  const [getId, setGetId] = useState(null);
  const [inputSearch, setInputSearch] = useState("");
  const [isModalUser, setIsModalUser] = useState(false);

  useEffect(() => {
    get_Alluser();
  }, []);

  const get_Alluser = async () => {
    setAllUser([]);
    setAllUserBackup([]);
    setLoading(true);
    await apiauth
      .get(`api/line/AllOwnerLine`)
      .then((res) => {
        const getalluser = res.data;
        if (getalluser.length !== 0) {
          setAllUser(getalluser);
          setAllUserBackup(getalluser);
        }
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
    setLoading(false);
  };

  const showModalUser = () => {
    setIsModalUser(!isModalUser);
    if (isModalUser === true) {
      setGetId(null);
    }
  };
  const showModalUserEdit = (id) => {
    setGetId(id);
    setIsModalUser(!isModalUser);
  };

  const showDeleteConfirm = (id, user) => {
    Swal.fire({
      title: `ยืนยันลบโทเคนนี้`,
      text: user.owner.name,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: `${t("confirm_deletion")}`,
      cancelButtonText: `${t("cancel")}`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        await apiauth
          .delete(`api/line/deleteOwnerLine/${id}`)
          .then(() => {
            OpenNotification({
              message: `${t("deleted_successfully")}`,
              type: 1,
            });
            get_Alluser();
          })
          .catch((err) => {
            OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
          });
      }
    });
  };

  const columns_alluser = [
    {
      title: `${t("icon")}`,
      render: (_, allUser) => (
        <LazyLoadImage
          alt={`${allUser.owner.name} icon`}
          className="h-10 object-contain m-0 rounded-md"
          src={
            `${URL_HOST}${allUser.owner.img_icon}` !== null
              ? `${URL_HOST}${allUser.owner.img_icon}`
              : null && allUser.owner.img_icon !== null
                ? `${URL_HOST}${allUser.owner.img_icon}`
                : imageEmpty
          }
          onError={({ currentTarget }) => {
            currentTarget.onerror =
              `${URL_HOST}${allUser.owner.img_icon}` !== null
                ? `${URL_HOST}${allUser.owner.img_icon}`
                : null; // prevents looping
            currentTarget.src = imageEmpty;
          }}
        />
      ),
    },
    {
      title: `โลโก้`,
      render: (_, allUser) => (
        <LazyLoadImage
          alt={`${allUser.owner.name} logo`}
          className="h-10 object-contain m-0 rounded-md"
          src={
            `${URL_HOST}${allUser.owner.img_logo}` !== null
              ? `${URL_HOST}${allUser.owner.img_logo}`
              : null && allUser.owner.img_logo !== null
                ? `${URL_HOST}${allUser.owner.img_logo}`
                : imageEmpty
          }
          onError={({ currentTarget }) => {
            currentTarget.onerror =
              `${URL_HOST}${allUser.owner.img_logo}` !== null
                ? `${URL_HOST}${allUser.owner.img_logo}`
                : null; // prevents looping
            currentTarget.src = imageEmpty;
          }}
        />
      ),
    },
    {
      title: `${t("name")}`,
      render: (_, allUser) => (
        <span className="block truncate" style={{ fontWeight: 600 }}>
          {allUser.owner.name}
        </span>
      ),
    },
    {
      title: "ชื่อบัญชีไลน์",
      dataIndex: "account_name",
      width: 50,
      render: (account_name) => (
        <span className="block truncate">{account_name}</span>
      ),
    },
    {
      title: "Channel secret",
      dataIndex: "channel_secret",

      render: (channel_secret) => (
        <span className="block" style={{ fontSize: 13, color: "var(--ink-500)" }}>
          {channel_secret}
        </span>
      ),
    },
    {
      title: "Channel access token",
      dataIndex: "channel_access_token",

      render: (channel_access_token) => (
        <span
          className="block w-36 truncate"
          style={{ fontSize: 13, color: "var(--ink-500)" }}
          title={channel_access_token}
        >
          {channel_access_token}
        </span>
      ),
    },
    {
      title: "Webhook key",
      dataIndex: "webhook_key",

      render: (webhook_key, row) => (
        <div className="flex items-center" style={{ gap: 4 }}>
          <span style={{ fontSize: 13, color: "var(--ink-500)" }}>
            {webhook_key}
          </span>
          <Button
            type="text"
            size="small"
            icon={<CopyOutlined />}
            aria-label="คัดลอก Webhook URL"
            title="คัดลอก Webhook URL"
            onClick={() => handleCopy(row.webhook_url)}
          />
        </div>
      ),
    },
    {
      title: `${t("management")}`,
      align: "right",
      dataIndex: "id",
      key: "id",
      render: (id, allUser) => (
        <div className="lb-row-actions">
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => showModalUserEdit(id)}
          >
            {t("edit")}
          </Button>
          <Button
            type="text"
            size="small"
            danger
            icon={<DeleteOutlined />}
            aria-label={`ลบ ${allUser.owner.name}`}
            onClick={() => showDeleteConfirm(id, allUser)}
          />
        </div>
      ),
    },
  ];
  // Shows the address that was copied, so a wrong domain is noticed before it reaches LINE.
  const handleCopy = async (url) => {
    const ok = await copyText(url);
    OpenNotification({
      message: ok ? "คัดลอก Webhook URL แล้ว" : "คัดลอกไม่ได้ เลือกข้อความนี้แล้วคัดลอกเอง",
      description: <span style={{ overflowWrap: "anywhere", userSelect: "all" }}>{url}</span>,
      type: ok ? 1 : 3,
      duration: ok ? 5 : 15,
    });
  };
  return (
    <div>
      {isModalUser ? (
        <Adduser
          isModalUser={isModalUser}
          showModalUser={showModalUser}
          get_Alluser={get_Alluser}
          allUser={allUser}
          getId={getId}
        />
      ) : (
        <></>
      )}
      <PageToolbar
        hint={
          <>
            LINE Channel ทั้งหมด{" "}
            <b className="num" style={{ color: "var(--ink-900)" }}>
              {allUser.length}
            </b>
          </>
        }
      >
        <Input
          name="password"
          id="outlined-textarea"
          autoComplete="off"
          prefix={<SearchOutlined aria-hidden="true" />}
          placeholder={"ชื่อเว็บ/TOKEN"}
          aria-label={"ค้นหา ชื่อเว็บ/TOKEN"}
          style={{ width: 280, maxWidth: "100%" }}
          value={inputSearch}
          onChange={(e) => {
            const currValue = e.target.value;
            setInputSearch(currValue);
            const filteredData = allUserBackup.filter(
              (entry) =>
                entry.owner.name
                  .toLowerCase()
                  .includes(currValue.toLowerCase()) ||
                entry.webhook_key
                  .toLowerCase()
                  .includes(currValue.toLowerCase()) ||
                entry.channel_access_token
                  .toLowerCase()
                  .includes(currValue.toLowerCase()) ||
                entry.channel_secret
                  .toLowerCase()
                  .includes(currValue.toLowerCase()),
            );
            setAllUser(filteredData);
          }}
        />
        <Button type="primary" icon={<PlusOutlined />} onClick={showModalUser}>
          เพิ่ม Token
        </Button>
      </PageToolbar>
      <Table
        size="middle"
        scroll={{
          x: 800,
        }}
        pagination={{ pageSize: 15 }}
        rowKey="id"
        columns={columns_alluser}
        dataSource={allUser}
        locale={{
          emptyText: <div className="lb-empty">ไม่พบ LINE Channel</div>,
        }}
        loading={loading}
      />
    </div>
  );
}
