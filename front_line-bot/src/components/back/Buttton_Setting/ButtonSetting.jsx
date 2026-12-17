import React, { useState, useEffect } from "react";
import { IMAGE_MAX_MB, tooBig } from "../../../ui/upload";
import OpenNotification from "../../../Toast/OpenNotification";
import apiForm from "../../../config/apiForm";
import { useTranslation } from "react-i18next";
import apiauth from "../../../config/apiauth";
import { Button } from "antd";
import Table from "../../../ui/SkTable";
import { DeleteOutlined, SaveOutlined, UploadOutlined } from "@ant-design/icons";
import imageEmpty from "../../../image/emptyimg.png";
import config from "../../../config/configapi";
import { LazyLoadImage } from "react-lazy-load-image-component";
import Swal from "sweetalert2";

const dropzoneStyle = {
  position: "relative",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 4,
  width: "100%",
  height: 80,
  border: "1px dashed var(--line)",
  borderRadius: 8,
  background: "var(--surface)",
  color: "var(--ink-400)",
  fontSize: 13,
  cursor: "pointer",
};

function ButtonSetting() {
  const { t } = useTranslation();
  const URL_HOST = `${config.API_SERVER}`;
  const [AllButton, setAllButton] = useState([]);
  const [imageButton, setImageButton] = useState({});
  const [imagePreviewButton, setImagePreviewButton] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    get_AllButton();
  }, []);
  const CreateButton = async () => {
    if (imagePreviewButton === null) {
      OpenNotification({
        message: `${t("fill_in_information_completely")}`,
        type: 4,
      });
      return;
    }
    const formData = new FormData();
    formData.append("img_button", imageButton);

    await apiForm
      .post(`api/button/addButton`, formData)
      .then((res) => {
        OpenNotification({ message: `${t("finish")}`, type: 1 });
        get_AllButton();
        return res.data;
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
  };
  const get_AllButton = async () => {
    setImageButton({});
    setImagePreviewButton(null);
    setAllButton([]);
    setLoading(true);
    await apiauth
      .get(`api/button/AllButton`)
      .then((res) => {
        const getallbtn = res.data;
        if (getallbtn.length !== 0) {
          setAllButton(getallbtn);
        }
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
    setLoading(false);
  };
  const handleUploadImageButton = (e) => {
    if (tooBig(e.target.files[0])) {
      OpenNotification({
        message: `${t("image_too_big", { n: IMAGE_MAX_MB })}`,
        type: 3,
      });
      return;
    }
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onloadend = () => {
      setImageButton(file);
      setImagePreviewButton(reader.result);
    };
    reader.readAsDataURL(file);
  };
  const handleDelButton = (e) => {
    setImageButton({});
    setImagePreviewButton(null);
  };

  const columns_allbtn = [
    {
      title: `ปุ่ม`,
      dataIndex: "img_button",
      render: (img_button) => (
        <LazyLoadImage
          alt="ปุ่ม Flex"
          className="h-12 object-contain m-0 rounded-md"
          src={
            `${URL_HOST}${img_button}` !== null
              ? `${URL_HOST}${img_button}`
              : null && img_button !== null
                ? `${URL_HOST}${img_button}`
                : imageEmpty
          }
          onError={({ currentTarget }) => {
            currentTarget.onerror =
              `${URL_HOST}${img_button}` !== null
                ? `${URL_HOST}${img_button}`
                : null; // prevents looping
            currentTarget.src = imageEmpty;
          }}
        />
      ),
    },

    {
      title: `${t("management")}`,
      align: "right",
      width: 120,
      dataIndex: "id",
      key: "id",
      render: (id, allBtn) => (
        <div className="lb-row-actions">
          <Button
            type="text"
            size="small"
            danger
            icon={<DeleteOutlined />}
            aria-label="ลบปุ่มนี้"
            title="ลบปุ่มนี้"
            onClick={() => showDeleteConfirm(id, allBtn)}
          />
        </div>
      ),
    },
  ];
  const showDeleteConfirm = (id, allBtn) => {
    Swal.fire({
      title: `ลบปุ่มนี้`,
      //   text: "ลบปุ่มนี้",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: `${t("confirm_deletion")}`,
      cancelButtonText: `${t("cancel")}`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await apiauth
            .delete(`api/button/deleteButton/${id}`)
            .then(async () => {
              // The server removes the button's picture with the button.
              OpenNotification({
                message: `${t("deleted_successfully")}`,
                type: 1,
              });
              get_AllButton();
            });
        } catch (e) {
          OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
        }
      }
    });
  };
  return (
    <div>
      <section
        aria-label="เพิ่มปุ่ม Flex"
        style={{
          padding: 16,
          marginBottom: 16,
          border: "1px solid var(--line)",
          borderRadius: 10,
          background: "var(--surface-sunk)",
        }}
      >
        <div
          className="flex items-center justify-between"
          style={{ gap: 8, marginBottom: 8 }}
        >
          <span style={{ fontSize: 15, fontWeight: 600 }}>เพิ่มปุ่ม Flex</span>
          <Button
            type="text"
            size="small"
            danger
            icon={<DeleteOutlined />}
            aria-label="ล้างรูปที่เลือก"
            title="ล้างรูปที่เลือก"
            onClick={handleDelButton}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center" style={{ gap: 16 }}>
          <div className="flex items-center justify-center" style={{ flex: "1 1 auto", minWidth: 0 }}>
            {imagePreviewButton ? (
              <img
                className="rounded-sm h-20"
                src={imagePreviewButton && imagePreviewButton}
                alt="nice2"
              />
            ) : (
              <label style={dropzoneStyle}>
                <UploadOutlined style={{ fontSize: 20 }} aria-hidden="true" />
                <span>{t("select_image_file")}</span>
                <input
                  type="file"
                  accept="image/png, image/jpeg,image/webp"
                  className="lb-visually-hidden"
                  name="imagedriving"
                  onChange={handleUploadImageButton}
                />
              </label>
            )}
          </div>
          <Button type="primary" icon={<SaveOutlined />} onClick={CreateButton}>
            {t("save")}
          </Button>
        </div>
      </section>
      <Table
        size="middle"
        scroll={{
          x: 800,
        }}
        pagination={{ pageSize: 15 }}
        rowKey="id"
        columns={columns_allbtn}
        dataSource={AllButton}
        locale={{
          emptyText: <div className="lb-empty">ยังไม่มีปุ่ม Flex</div>,
        }}
        loading={loading}
      />
    </div>
  );
}

export default ButtonSetting;
