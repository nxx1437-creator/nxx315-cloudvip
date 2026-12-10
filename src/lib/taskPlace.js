// Nhớ "chỗ đang làm nhiệm vụ" (Link rút gọn / Taskvn / Offerwall) để khi nhà cung cấp cho quay về trang Nhiệm vụ
// thì mở lại đúng chỗ đó. Chỉ nhớ trong 2 tiếng, quá lâu thì về mặc định (Link rút gọn).
const KEY = "tasks_last_place";
const MAX_AGE_MS = 2 * 60 * 60 * 1000;

const DEFAULT_PLACE = { category: "links", view: "taskvn" };

export function loadTaskPlace() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_PLACE };
    const p = JSON.parse(raw);
    if (!p || Date.now() - Number(p.t || 0) > MAX_AGE_MS) {
      return { ...DEFAULT_PLACE };
    }
    return {
      category: p.category === "taskvn" ? "taskvn" : "links",
      view: p.view === "offerwall" ? "offerwall" : "taskvn",
    };
  } catch {
    return { ...DEFAULT_PLACE };
  }
}

export function saveTaskPlace(patch) {
  try {
    const cur = loadTaskPlace();
    localStorage.setItem(KEY, JSON.stringify({ ...cur, ...patch, t: Date.now() }));
  } catch {
    /* bỏ qua */
  }
}
