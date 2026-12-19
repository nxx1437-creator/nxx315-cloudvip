// Nhớ "chỗ đang làm nhiệm vụ" (Link rút gọn / Taskvn / Offerwall) để khi nhà cung cấp cho quay về trang Nhiệm vụ
// thì mở lại đúng chỗ đó.
// Mặc định vào trang Nhiệm vụ là "Link rút gọn". Chỉ mở lại Taskvn/Offerwall khi bạn vừa bấm vào đó
// trong vòng 10 phút (đang đi làm nhiệm vụ và quay về). Quá 10 phút thì về Link rút gọn.
const KEY = "tasks_last_place";
const MAX_AGE_MS = 2 * 60 * 60 * 1000;
const RETURN_MS = 10 * 60 * 1000;

const DEFAULT_PLACE = { category: "links", view: "taskvn" };

export function loadTaskPlace() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_PLACE };
    const p = JSON.parse(raw);
    const age = Date.now() - Number((p && p.t) || 0);
    if (!p || age > MAX_AGE_MS) {
      return { ...DEFAULT_PLACE };
    }
    return {
      category: p.category === "taskvn" && age < RETURN_MS ? "taskvn" : "links",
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
