// Kết nối WordPress qua REST API (có sẵn trong mọi WordPress 5.6+),
// xác thực bằng "Mật khẩu ứng dụng" (Application Password).

// Chấp nhận mọi kiểu người dùng dán vào: "tenmien.com", "https://tenmien.com/wp-login.php",
// "https://tenmien.com/wp-admin/post-new.php"... và trả về địa chỉ gốc của web.
export function normalizeUrl(url) {
  let u = String(url || "").trim();
  if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
  try {
    const parsed = new URL(u);
    let path = parsed.pathname;
    const wpPart = path.search(/\/(wp-login\.php|wp-admin|wp-json|wp-content|wp-includes|xmlrpc\.php|index\.php)(\/|$|\?)/i);
    if (wpPart !== -1) path = path.slice(0, wpPart);
    return `${parsed.protocol}//${parsed.host}${path}`.replace(/\/+$/, "");
  } catch {
    return u.replace(/\/+$/, "");
  }
}

function authHeader(site) {
  const password = String(site.appPassword).replace(/\s+/g, "");
  const token = Buffer.from(`${site.username}:${password}`).toString("base64");
  return `Basic ${token}`;
}

// Hai kiểu địa chỉ REST API: /wp-json/... (thường dùng) và /?rest_route=... (khi web tắt đường dẫn đẹp).
function apiUrls(site, endpoint) {
  const base = normalizeUrl(site.url);
  const [route, query] = endpoint.split("?");
  return [
    `${base}/wp-json/wp/v2/${route}${query ? `?${query}` : ""}`,
    `${base}/?rest_route=/wp/v2/${route}${query ? `&${query}` : ""}`,
  ];
}

async function callOnce(site, url, method, body) {
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: {
        Authorization: authHeader(site),
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(30_000),
    });
  } catch (err) {
    throw new Error(`Không kết nối được tới ${normalizeUrl(site.url)}: ${err.cause?.message || err.message}`);
  }
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  return { res, text, data };
}

async function wpRequest(site, endpoint, { method = "GET", body } = {}) {
  const [primary, fallback] = apiUrls(site, endpoint);
  let { res, text, data } = await callOnce(site, primary, method, body);

  // /wp-json không dùng được (404 hoặc trả về trang HTML) thì thử kiểu ?rest_route=
  if ((res.status === 404 && data?.code !== "rest_post_invalid_id") || (res.ok && data === null)) {
    const second = await callOnce(site, fallback, method, body);
    if (second.data !== null) ({ res, text, data } = second);
  }

  if (!res.ok) {
    const msg = data?.message || text.slice(0, 200) || res.statusText;
    if (res.status === 401 || res.status === 403) {
      if (data?.code === "rest_not_logged_in") {
        throw new Error(
          "WordPress không nhận được thông tin đăng nhập. Kiểm tra lại tên đăng nhập và Mật khẩu ứng dụng; nếu đúng rồi thì máy chủ web hoặc plugin bảo mật đang chặn đăng nhập qua API (cần nhờ bên quản trị hosting mở).",
        );
      }
      throw new Error(`Sai tên đăng nhập hoặc mật khẩu ứng dụng (${res.status}): ${msg}`);
    }
    if (res.status === 404) {
      throw new Error(`Không tìm thấy WordPress tại ${normalizeUrl(site.url)}. Kiểm tra lại địa chỉ web, hoặc REST API đang bị plugin tắt.`);
    }
    throw new Error(`WordPress báo lỗi ${res.status}: ${msg}`);
  }
  if (data === null) {
    throw new Error(
      `Web ${normalizeUrl(site.url)} không trả về dữ liệu WordPress. Hãy nhập đúng địa chỉ trang chủ (ví dụ https://tenmien.com). Nếu đã đúng, có thể plugin bảo mật hoặc tường lửa (Cloudflare...) đang chặn.`,
    );
  }
  return data;
}

export async function testConnection(site) {
  const me = await wpRequest(site, "users/me?context=edit");
  const canPublish = Boolean(me?.capabilities?.publish_posts);
  return { user: me.name, canPublish };
}

export async function listCategories(site) {
  const cats = await wpRequest(site, "categories?per_page=100&_fields=id,name");
  return cats.map((c) => ({ id: c.id, name: c.name }));
}

// Tìm thẻ (tag) theo tên, chưa có thì tạo mới. Trả về danh sách id.
async function resolveTags(site, tagNames) {
  const ids = [];
  for (const name of tagNames) {
    const found = await wpRequest(site, `tags?search=${encodeURIComponent(name)}&_fields=id,name`);
    const exact = found.find((t) => t.name.toLowerCase() === name.toLowerCase());
    if (exact) {
      ids.push(exact.id);
    } else {
      const created = await wpRequest(site, "tags", { method: "POST", body: { name } });
      ids.push(created.id);
    }
  }
  return ids;
}

// Tìm chuyên mục theo tên trên từng web (mỗi web có id chuyên mục khác nhau).
async function resolveCategories(site, categoryNames) {
  if (!categoryNames.length) return [];
  const all = await listCategories(site);
  const ids = [];
  for (const name of categoryNames) {
    const match = all.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (match) ids.push(match.id);
  }
  return ids;
}

/**
 * Đăng một bài lên một web WordPress.
 * post: { title, content, status: "publish" | "draft" | "future", date?, excerpt?, tags?: string[], categories?: string[] }
 */
export async function createPost(site, post) {
  const body = {
    title: post.title,
    content: post.content,
    status: post.status,
  };
  if (post.excerpt) body.excerpt = post.excerpt;
  if (post.status === "future" && post.date) body.date = post.date; // giờ theo múi giờ của web

  if (post.tags?.length) body.tags = await resolveTags(site, post.tags);
  if (post.categories?.length) {
    const catIds = await resolveCategories(site, post.categories);
    if (catIds.length) body.categories = catIds;
  }

  const created = await wpRequest(site, "posts", { method: "POST", body });
  return { id: created.id, link: created.link, status: created.status };
}

// Tiêu đề các bài gần đây (để AI tránh viết trùng).
export async function recentPostTitles(site, count = 50) {
  const posts = await wpRequest(site, `posts?per_page=${count}&status=publish,future,draft&_fields=title`);
  return posts
    .map((p) => String(p.title?.rendered ?? p.title?.raw ?? "").replace(/<[^>]+>/g, "").trim())
    .filter(Boolean);
}
