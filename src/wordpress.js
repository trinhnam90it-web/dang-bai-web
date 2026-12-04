// Kết nối WordPress qua REST API (có sẵn trong mọi WordPress 5.6+),
// xác thực bằng "Mật khẩu ứng dụng" (Application Password).

export function normalizeUrl(url) {
  let u = String(url || "").trim();
  if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
  return u.replace(/\/+$/, "");
}

function authHeader(site) {
  const password = String(site.appPassword).replace(/\s+/g, "");
  const token = Buffer.from(`${site.username}:${password}`).toString("base64");
  return `Basic ${token}`;
}

async function wpRequest(site, endpoint, { method = "GET", body } = {}) {
  const url = `${normalizeUrl(site.url)}/wp-json/wp/v2/${endpoint}`;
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
    throw new Error(`Không kết nối được tới ${site.url}: ${err.cause?.message || err.message}`);
  }

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const msg = data?.message || text.slice(0, 200) || res.statusText;
    if (res.status === 401 || res.status === 403) {
      throw new Error(`Sai tên đăng nhập hoặc mật khẩu ứng dụng (${res.status}): ${msg}`);
    }
    if (res.status === 404) {
      throw new Error(`Không tìm thấy REST API của WordPress tại ${url}. Kiểm tra lại địa chỉ web.`);
    }
    throw new Error(`WordPress báo lỗi ${res.status}: ${msg}`);
  }
  if (data === null) {
    throw new Error(`Web ${site.url} không trả về dữ liệu WordPress hợp lệ.`);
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
