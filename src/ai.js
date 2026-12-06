// AI viết bài và chọn chủ đề bằng Claude API.
import Anthropic from "@anthropic-ai/sdk";
import { getSettings } from "./settings.js";

const MODEL = "claude-opus-5-5";

const SYSTEM_PROMPT = `Bạn là biên tập viên nội dung chuyên viết bài chuẩn SEO cho website doanh nghiệp Việt Nam.
Viết bằng tiếng Việt có dấu, tự nhiên, chính xác, hữu ích cho người đọc. Không bịa số liệu, giá cả hay thông tin liên hệ cụ thể; chỉ dùng thông tin doanh nghiệp được cung cấp. Nếu thiếu thông tin thì viết chung, không để chỗ trống.

Trả lời đúng định dạng sau, không thêm gì khác:
TIÊU ĐỀ: <tiêu đề bài viết, dưới 70 ký tự, có từ khóa chính>
MÔ TẢ: <đoạn tóm tắt 1-2 câu, dưới 160 ký tự>
THẺ: <3-6 từ khóa, cách nhau bằng dấu phẩy>
---
<nội dung bài viết bằng HTML: dùng <h2>, <h3>, <p>, <ul>/<li>, <strong>. Không dùng <h1>, <html>, <body> hay markdown>`;

let client = null;
let clientKey = null;

function apiKey() {
  return getSettings().anthropicApiKey || process.env.ANTHROPIC_API_KEY || "";
}

export function aiAvailable() {
  return Boolean(apiKey() || process.env.ANTHROPIC_AUTH_TOKEN);
}

function getClient() {
  const key = apiKey();
  if (!client || clientKey !== key) {
    client = key ? new Anthropic({ apiKey: key }) : new Anthropic();
    clientKey = key;
  }
  return client;
}

async function ask({ system, prompt, maxTokens = 64000, effort = "medium" }) {
  const stream = getClient().beta.messages.stream({
    model: MODEL,
    max_tokens: maxTokens,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort },
    system,
    messages: [{ role: "user", content: prompt }],
  });
  const message = await stream.finalMessage();
  if (message.stop_reason === "refusal") {
    throw new Error("AI từ chối viết chủ đề này. Hãy thử diễn đạt chủ đề theo cách khác.");
  }
  if (message.stop_reason === "max_tokens") {
    throw new Error("Bài viết quá dài và bị cắt giữa chừng. Hãy chọn độ dài ngắn hơn.");
  }
  return message.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("");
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
 * options: { topic, keywords?, length?: "ngan"|"vua"|"dai", tone?, notes?, businessInfo?, avoidTitles?: string[] }
 */
export async function writeArticle({ topic, keywords, length = "vua", tone, notes, businessInfo, avoidTitles }) {
  const words = { ngan: "khoảng 500 từ", vua: "khoảng 1000 từ", dai: "khoảng 1800 từ" }[length] ?? "khoảng 1000 từ";
  const request = [
    businessInfo ? `Thông tin doanh nghiệp (chỉ dùng thông tin này, không bịa thêm):\n${businessInfo}\n` : "",
    `Chủ đề: ${topic}`,
    keywords ? `Từ khóa SEO cần có: ${keywords}` : "",
    `Độ dài: ${words}`,
    tone ? `Giọng văn: ${tone}` : "",
    notes ? `Yêu cầu thêm: ${notes}` : "",
    avoidTitles?.length
      ? `Web đã có các bài sau, KHÔNG viết trùng nội dung hay tiêu đề:\n- ${avoidTitles.slice(0, 40).join("\n- ")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  return parseArticle(await ask({ system: SYSTEM_PROMPT, prompt: request }));
}

/**
 * AI tự chọn chủ đề và từ khóa mới cho web, không trùng bài đã có.
 * Trả về { topic, keyword }.
 */
export async function pickTopic({ siteName, siteDescription, businessInfo, existingTitles, usedKeywords }) {
  const prompt = [
    `Website: ${siteName}${siteDescription ? ` - ${siteDescription}` : ""}`,
    businessInfo ? `Thông tin doanh nghiệp:\n${businessInfo}` : "",
    existingTitles?.length ? `Các bài đã có trên web:\n- ${existingTitles.slice(0, 40).join("\n- ")}` : "",
    usedKeywords?.length ? `Các từ khóa đã viết gần đây:\n- ${usedKeywords.slice(-40).join("\n- ")}` : "",
    "",
    "Hãy đề xuất 1 chủ đề bài viết MỚI giúp SEO cho website này: đúng lĩnh vực của web, nhắm vào một từ khóa mà khách hàng Việt Nam hay tìm trên Google, không trùng các bài và từ khóa ở trên.",
    "Trả lời đúng 2 dòng, không thêm gì khác:",
    "CHỦ ĐỀ: <chủ đề bài viết>",
    "TỪ KHÓA: <từ khóa SEO chính>",
  ]
    .filter((l) => l !== "")
    .join("\n");

  const text = await ask({
    system: "Bạn là chuyên gia SEO nội dung cho doanh nghiệp Việt Nam.",
    prompt,
    maxTokens: 16000,
    effort: "low",
  });
  const topic = text.match(/^CHỦ ĐỀ:\s*(.+)$/im)?.[1]?.trim();
  const keyword = text.match(/^TỪ KHÓA:\s*(.+)$/im)?.[1]?.trim();
  if (!topic) throw new Error("AI không đề xuất được chủ đề, sẽ thử lại lần sau.");
  return { topic, keyword: keyword || topic };
}

export function describeAiError(err) {
  if (err instanceof Anthropic.AuthenticationError) return "Khóa AI (Anthropic API key) không đúng.";
  if (err instanceof Anthropic.PermissionDeniedError) return "Khóa AI không có quyền dùng, kiểm tra tài khoản Anthropic.";
  if (err instanceof Anthropic.RateLimitError) return "AI đang quá tải hoặc hết hạn mức, thử lại sau ít phút.";
  if (err instanceof Anthropic.APIStatusError) {
    if (/credit balance/i.test(err.message)) return "Tài khoản AI đã hết tiền, hãy nạp thêm ở platform.claude.com (Billing).";
    return `Lỗi từ dịch vụ AI (${err.status}): ${err.message}`;
  }
  if (err instanceof Anthropic.APIConnectionError) return "Không kết nối được tới dịch vụ AI.";
  return err.message;
}
