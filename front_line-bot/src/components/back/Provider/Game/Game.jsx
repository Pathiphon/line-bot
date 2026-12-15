import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "antd";
import { PageSkeleton } from "../../../../ui/Skeleton";
import { ArrowLeftOutlined, PlusOutlined } from "@ant-design/icons";
import API_URL from "../../../../config/api";
import config from "../../../../config/configapi";
import imageEmpty from "../../../../image/emptyimg.png";
import { LazyLoadImage } from "react-lazy-load-image-component";

import DraggableImageGrid from "./DraggableImageGrid";
import OpenNotification from "../../../../Toast/OpenNotification";
import { useTranslation } from "react-i18next";
import apiauth from "../../../../config/apiauth";

function Game() {
  const {t} = useTranslation();
  let { providerId } = useParams();
  const navigate = useNavigate();
  const URL_HOST = `${config.API_SERVER}`;
  const [allCamp, setAllCamp] = useState({});
  const [allGame, setAllGame] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalGame, setIsModalGame] = useState(false);
  const [gameId, setGameId] = useState(null);

  useEffect(() => {
    get_AllCamp();
    get_AllGame();
  }, []);
  const get_AllCamp = async () => {
    await apiauth.get(`api/game_provider/OneProviderAdmin/${providerId}`)
      .then((res) => {
        const getallprovider = res.data;
        if (getallprovider.length !== 0) {
          setAllCamp(getallprovider);
        }
      })
      .catch((err) => {
        console.log(err);
      });
  };
  const get_AllGame = async () => {
    setAllGame([]);
    setLoading(true);
    await apiauth.get(`api/game/allGameAdmin/${providerId}`)
      .then((res) => {
        const getallgame = res.data;
        if (getallgame.length !== 0) {
          setAllGame(getallgame);
        }
      })
      .catch((err) => {
        OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
      });
    setLoading(false);
  };
  const showModal = () => {
    setGameId(null);
    setIsModalGame(!isModalGame);
  };

  const handleOrderChange = async (newOrder) => {
    try {
      const updatedItems = newOrder.map((item, index) => ({
        id: item.id,
        order: index + 1,
      }));   
      await apiauth.put(`api/game/updateOrderGame`, updatedItems).then((res) => {
        get_AllGame();
      });
    } catch (error) {
      OpenNotification({ message: `${t("an_error_occurred")}`, type: 4 });
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>
          {t("back")}
        </Button>
      </div>
      {loading ? (
        <PageSkeleton rows={5} />
      ) : (
        <div>
          <div
            className="flex flex-wrap items-center"
            style={{ gap: 16, marginBottom: 16 }}
          >
            <div style={{ flex: "none" }}>
              <LazyLoadImage
                alt={allCamp.provider_name}
                className="h-16 w-16 object-contain m-0 rounded-md"
                src={
                  `${URL_HOST}${allCamp.img_provider}` !== null
                    ? `${URL_HOST}${allCamp.img_provider}`
                    : null && allCamp.img_provider !== null
                    ? `${URL_HOST}${allCamp.img_provider}`
                    : imageEmpty
                }
                onError={({ currentTarget }) => {
                  currentTarget.onerror =
                    `${URL_HOST}${allCamp.img_provider}` !== null
                      ? `${URL_HOST}${allCamp.img_provider}`
                      : null; // prevents looping
                  currentTarget.src = imageEmpty;
                }}
              />
            </div>

            <div style={{ flex: "1 1 200px", minWidth: 0 }}>
              <h2
                className="truncate"
                style={{ fontSize: 16, fontWeight: 600, margin: 0 }}
              >
                {allCamp.provider_name}
              </h2>
              <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--ink-400)" }}>
                {t("all_games")}{" "}
                <b className="num" style={{ color: "var(--ink-900)" }}>
                  {allGame.length}
                </b>
                {" · "}ลากการ์ดเพื่อจัดลำดับ
              </p>
            </div>

            <Button type="primary" icon={<PlusOutlined />} onClick={showModal}>
              {t("add_games")}
            </Button>
          </div>

          <div
            style={{
              padding: 8,
              borderRadius: 10,
              border: "1px solid var(--line)",
              background: "var(--surface-sunk)",
            }}
          >
            {allGame.length === 0 ? (
              <div className="lb-empty">ยังไม่มีเกมในค่ายนี้</div>
            ) : null}
            <DraggableImageGrid
              allGame={allGame}
              onOrderChange={handleOrderChange}
              isModalGame={isModalGame}
              showModal={showModal}
              get_AllGame={get_AllGame}
              gameId={gameId}
              providerId={providerId}
              setGameId={setGameId}
              setIsModalGame={setIsModalGame}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default Game;
