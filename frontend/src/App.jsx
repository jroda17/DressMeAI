import { useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { getClothes, getStyleProfile } from "./api";
import AppLayout from "./components/AppLayout";
import ClosetPage from "./pages/Closet";
import DashboardPage from "./pages/Dashboard";
import OutfitPage from "./pages/Outfit";
import StylePage from "./pages/Style";

const EMPTY_PROFILE = {
  id: 1,
  liked_styles: [],
  disliked_styles: [],
  preferred_colors: [],
  preferred_occasions: [],
  notes: "",
};

function App() {
  const [clothes, setClothes] = useState([]);
  const [styleProfile, setStyleProfile] = useState(EMPTY_PROFILE);
  const [lastOutfit, setLastOutfit] = useState(() => {
    const saved = localStorage.getItem("dressmeai:last_outfit");
    return saved ? JSON.parse(saved) : null;
  });
  const [loadingInitial, setLoadingInitial] = useState(true);

  const refreshClothes = async () => {
    const data = await getClothes();
    setClothes(data);
    return data;
  };

  const refreshStyleProfile = async () => {
    const profile = await getStyleProfile();
    setStyleProfile(profile);
    return profile;
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        await Promise.all([refreshClothes(), refreshStyleProfile()]);
      } finally {
        setLoadingInitial(false);
      }
    };
    bootstrap();
  }, []);

  useEffect(() => {
    if (!lastOutfit) {
      localStorage.removeItem("dressmeai:last_outfit");
      return;
    }
    localStorage.setItem("dressmeai:last_outfit", JSON.stringify(lastOutfit));
  }, [lastOutfit]);

  const dashboardData = useMemo(
    () => ({
      clothesCount: clothes.length,
      lastOutfit,
    }),
    [clothes.length, lastOutfit],
  );

  return (
    <AppLayout loading={loadingInitial}>
      <Routes>
        <Route path="/" element={<DashboardPage data={dashboardData} />} />
        <Route
          path="/closet"
          element={
            <ClosetPage
              clothes={clothes}
              onClothesRefresh={refreshClothes}
            />
          }
        />
        <Route
          path="/outfit"
          element={
            <OutfitPage
              clothes={clothes}
              styleProfile={styleProfile}
              onOutfitGenerated={setLastOutfit}
            />
          }
        />
        <Route
          path="/style"
          element={
            <StylePage
              styleProfile={styleProfile}
              onProfileUpdated={setStyleProfile}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  );
}

export default App;
