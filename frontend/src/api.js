const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, options);
  if (!response.ok) {
    let detail = "Ocurrió un error inesperado.";
    try {
      const data = await response.json();
      detail = data.detail || detail;
    } catch {
      // no-op
    }
    throw new Error(detail);
  }

  if (response.status === 204) {
    return null;
  }
  return response.json();
}

export function getImageUrl(filename) {
  return `${API_BASE_URL}/api/clothes/image/${filename}`;
}

export async function getClothes() {
  return request("/api/clothes");
}

export async function uploadClothing(file) {
  const formData = new FormData();
  formData.append("file", file);
  return request("/api/clothes/upload", {
    method: "POST",
    body: formData,
  });
}

export async function deleteClothing(itemId) {
  return request(`/api/clothes/${itemId}`, {
    method: "DELETE",
  });
}

export async function updateClothingWarmth(itemId, warmth) {
  return request(`/api/clothes/${itemId}/warmth`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ warmth }),
  });
}

export async function generateOutfit(payload) {
  return request("/api/outfit/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export async function getStyleProfile() {
  return request("/api/style-profile");
}

export async function updateStyleProfile(payload) {
  return request("/api/style-profile/update", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}
