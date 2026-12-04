// AI viết bài bằng Claude API.
import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-opus-5-5";

const SYSTEM_PROMPT = `Bạn là biên tập viên nội dung chuyên viết bài chuẩn SEO cho website doanh nghiệp Việt Nam.
Viết bằng tiếng Việt có dấu, tự nhiên, chính xác, hữu ích cho người đọc. Không bịa số liệu, giá cả hay thông tin liên hệ cụ thể; nếu cần thì để chỗ trống dạng [điền thông tin].

Trả lời đúng định dạng sau, không thêm gì khác:
TIÊU ĐỀ: <tiêu đề bài viết, dưới 70 ký tự>
MÔ TẢ: <đoạn tóm tắt 1-2 câu, dưới 160 ký tự>
THẺ: <3-6 từ khóa, cách nhau bằng dấu phẩy>
---
<nội dung bài viết bằng HTML: dùng <h2>, <h3>, <p>, <ul>/<li>, <strong>. Không dùng <h1>, <html>, <body> hay markdown>`;

let client = null;

export function aiAvailable() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

function getClient() {
  if (!client) client = new Anthropic();
  return client;
}

function parseArticle(text) {
  const [head, ...rest] = text.split(/^---\s*$/m);
  const body = rest.join("---").trim();
  const pick = (label) => head.match(new RegExp(`^${label}:\\s*(.+)$`, "mi"))?.[1]?.trim() ?? "";
  const title = pick("TIÊU ĐỀ");
  if (!title || !body) {
    throw new Error("AI trả về bài viết không đúng định dạng, vui lòng thử lại.");
  }
  const tags = pick("THẺ")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  // Bỏ khối ```html nếu AI lỡ thêm vào
  const content = body.replace(/^```(?:html)?\s*/i, "").replace(/```\s*$/, "").trim();
  return { title, excerpt: pick("MÔ TẢ"), tags, content };
}

/**
 * options: { topic, keywords?, length?: "ngan"|"vua"|"dai", tone?, notes? }
 */
export async function writeArticle({ topic, keywords, length = "vua", tone, notes }) {
  const words = { ngan: "khoảng 500 từ", vua: "khoảng 1000 từ", dai: "khoảng 1800 từ" }[length] ?? "khoảng 1000 từ";
  const request = [
    `Chủ đề: ${topic}`,
    keywords ? `Từ khóa SEO cần có: ${keywords}` : "",
    `Độ dài: ${words}`,
    tone ? `Giọng văn: ${tone}` : "",
    notes ? `Yêu cầu thêm: ${notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const stream = getClient().beta.messages.stream({
    model: MODEL,
    max_tokens: 64000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium" },
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: request }],
  });
  const message = await stream.finalMessage();

  if (message.stop_reason === "refusal") {
    throw new Error("AI từ chối viết chủ đề này. Hãy thử diễn đạt chủ đề theo cách khác.");
  }
  if (message.stop_reason === "max_tokens") {
    throw new Error("Bài viết quá dài và bị cắt giữa chừng. Hãy chọn độ dài ngắn hơn.");
  }

  const text = message.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("");
  return parseArticle(text);
}

export function describeAiError(err) {
  if (err instanceof Anthropic.AuthenticationError) return "Khóa ANTHROPIC_API_KEY không đúng.";
  if (err instanceof Anthropic.RateLimitError) return "AI đang quá tải hoặc hết hạn mức, thử lại sau ít phút.";
  if (err instanceof Anthropic.APIStatusError) return `Lỗi từ dịch vụ AI (${err.status}): ${err.message}`;
  if (err instanceof Anthropic.APIConnectionError) return "Không kết nối được tới dịch vụ AI.";
  return err.message;
}
