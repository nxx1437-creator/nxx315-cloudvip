// Nhớ "chỗ đang làm nhiệm vụ" (Link rút gọn / Taskvn / Offerwall) để khi nhà cung cấp cho quay về trang Nhiệm vụ
// thì mở lại đúng chỗ đó.
// Mặc định vào trang Nhiệm vụ là Taskvn. Chỉ mở lại "Link rút gọn" khi bạn vừa bấm làm một link rút gọn
// trong vòng 10 phút (đang đi làm nhiệm vụ và quay về). Quá 10 phút thì về Taskvn.
const KEY = "tasks_last_place";
const MAX_AGE_MS = 2 * 60 * 60 * 1000;
const LINK_RETURN_MS = 10 * 60 * 1000;

const DEFAULT_PLACE = { category: "taskvn", view: "taskvn" };

function startedLinkTaskRecently() {
  try {
    const t = Number(localStorage.getItem("pending_task_time") || 0);
    return t > 0 && Date.now() - t < LINK_RETURN_MS;
  } catch {
    return false;
  }
}

export function loadTaskPlace() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_PLACE };
    const p = JSON.parse(raw);
    if (!p || Date.now() - Number(p.t || 0) > MAX_AGE_MS) {
      return { ...DEFAULT_PLACE };
    }
    return {
      category: p.category === "links" && startedLinkTaskRecently() ? "links" : "taskvn",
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
