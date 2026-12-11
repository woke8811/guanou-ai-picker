/* 智选铺 · 规则引擎（纯前端，无后端/无付费 API） */
(function () {
const $ = id => document.getElementById(id);
const chipsBox = $("sampleChips");

// 示例 chips
SAMPLES.slice(0, 6).forEach(s => {
const b = document.createElement("button");
b.className = "chip";
b.textContent = "试试：" + s.name;
b.onclick = () => { fillForm(s); generate();};
chipsBox.appendChild(b);
});

function fillForm(s) {
$("pName").value = s.name;
$("pCat").value = s.cat;
$("pCost").value = s.cost;
$("pPrice").value = s.price;
$("pAudience").value = s.audience;
$("pNote").value = s.note;
}

// 名字哈希 → 稳定伪随机（同一商品每次评分一致）
function hashStr(str) {
let h = 0;
for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
return h;
}
function seeded(h, i) { return ((h >> (i * 5)) % 97 + 97) % 97 / 100;}

function pick(arr, n, seed) {
const out = [], copy = arr.slice();
let s = seed;
while (out.length < n && copy.length) {
s = (s * 1103515245 + 12345) >>> 0;
out.push(copy.splice(s % copy.length, 1)[0]);
}
return out;
}

let currentCopy = { xiaohongshu: "", douyin: "", wechat: ""};
let activeTab = "xiaohongshu";
let lastReportText = "";

function generate() {
const name = $("pName").value.trim();
const cat = $("pCat").value;
const catLabel = $("pCat").selectedOptions[0].textContent;
const cost = parseFloat($("pCost").value);
const price = parseFloat($("pPrice").value);
const audience = $("pAudience").value.trim() || CAT_AUDIENCE[cat];
const note = $("pNote").value.trim();

if (!name) { alert("请先填写商品名称"); $("pName").focus(); return;}
if (!cost || cost <= 0) { alert("请填写进货成本（大于 0 的数字）"); $("pCost").focus(); return;}

const h = hashStr(name + cat);
const hot = 55 + Math.round(seeded(h, 0) * 40); // 市场热度 55–95
const comp = 35 + Math.round(seeded(h, 1) * 55); // 竞争强度
const easy = 55 + Math.round(seeded(h, 2) * 40); // 上手容易度
const margin = price && price > 0? (price - cost) / price: null;
const profit = margin!== null
? Math.max(5, Math.min(98, Math.round(margin * 100 * 1.4)))
: 60 + Math.round(seeded(h, 3) * 25);
const total = Math.round(hot * 0.3 + profit * 0.35 + (100 - comp) * 0.2 + easy * 0.15);

// 卖点
const base = CAT_POINTS[cat];
const points = pick(base, 3, h);
if (note) points.push("你提到的亮点：" + note);
if (name.includes("云南") || name.includes("滇") || note.includes("云南"))
points.push("云南原产地故事，好讲、好拍、好传播");
points.push("目标人群：" + audience + "，痛点明确、转化路径短");

// 定价
const low = Math.round(cost * 2.2 * 10) / 10;
const mid = Math.round(cost * 2.6 * 10) / 10;
const high = Math.round(cost * 3.0 * 10) / 10;
const psy = Math.floor(mid) + 0.9;
let priceHtml = "";
if (price && price > 0) {
const m = ((price - cost) / price * 100).toFixed(0);
const verdict = price < low? "偏低：利润被压缩，可考虑提价或做组合装"
: price > high? "偏高：需靠品牌/品质故事支撑，否则转化会吃力"
: "合理区间内，毛利率健康";
priceHtml = `<p>你定的价 <b>¥${price}</b>，毛利率约 <b>${m}%</b>，${verdict}。</p>
<p>建议售价区间：<b>¥${low} – ¥${high}</b>，主推价 <b>¥${mid}</b>（心理定价 ¥${psy} 更易下单）。</p>
<p>组合建议：2 件 9 折 / 3 件 85 折，拉高客单价；搭配一件低成本赠品做“加量不加价”。</p>`;
} else {
priceHtml = `<p>按成本 ¥${cost} 测算，建议售价区间：<b>¥${low} – ¥${high}</b>。</p>
<p>主推价 <b>¥${mid}</b>（心理定价 ¥${psy} 更易下单），对应毛利率约 ${Math.round((mid - cost) / mid * 100)}%。</p>
<p>组合建议：2 件 9 折 / 3 件 85 折，拉高客单价；搭配一件低成本赠品做“加量不加价”。</p>`;
}

// 文案
const top3 = points.slice(0, 3).join("、");
currentCopy = {
xiaohongshu:
`✨${name}｜${audience}真的会爱上
${top3}，用过就回不去！

${note? "💡 " + note + "\n": ""}💰 现在入手只要 ¥${price || mid}，性价比直接拉满
📌 喜欢的姐妹先收藏，需要的时候不迷路～

#${catLabel} #好物分享 #${name.replace(/[ 0-9a-zA-Z.]/g, "").slice(0, 6) || "好物推荐"}`,
douyin:
`家人们，今天这款${name}我真的要吹爆！
${top3}。
${note? "最关键的是，" + note + "，": ""}这个价格只要 ¥${price || mid}，${audience}闭眼入都不踩雷！
想要的点左下角，数量不多，先到先得！`,
wechat:
`${name}
${points.slice(0, 3).map(p => "✔ " + p).join("\n")}
💰 到手价 ¥${price || mid}｜${audience}首选
感兴趣私我，支持试用 / 团购优惠～`
};

// 结论
const verdict = total >= 75? "✅ 值得上：热度、利润、竞争三项均衡，建议小批量先上 20–30 件试销，跑通后再补货。"
: total >= 60? "⚠️ 谨慎试：有机会但有短板（利润或竞争），先小批量试销，用文案和组合装拉开差距。"
: "🔍 先观望：当前测算偏弱，建议换个价格带或换个差异化卖点再测一次。";

// 渲染
$("emptyState").hidden = true;
$("report").hidden = false;
$("rName").textContent = name;
$("sTotal").textContent = total;
const setMeter = (id, vId, v) => { $(id).style.width = v + "%"; $(vId).textContent = v;};
setMeter("mHot", "vHot", hot);
setMeter("mProfit", "vProfit", profit);
setMeter("mComp", "vComp", comp);
setMeter("mEasy", "vEasy", easy);
$("rVerdict").textContent = verdict;
$("rPoints").innerHTML = points.map(p => `<li>${p}</li>`).join("");
$("rPrice").innerHTML = priceHtml;
$("rRisks").innerHTML = pick(CAT_RISKS[cat], 3, h + 7).map(r => `<li>${r}</li>`).join("");
showTab(activeTab);

lastReportText =
`${name}（${catLabel}）
综合评分：${total}/100（热度 ${hot}｜利润 ${profit}｜竞争 ${comp}｜上手 ${easy}）
结论：${verdict}
核心卖点：
${points.map(p => "· " + p).join("\n")}
定价：${price? "自定价 ¥" + price: "未定价"}，建议区间 ¥${low}–¥${high}，主推 ¥${mid}
小红书文案：
${currentCopy.xiaohongshu}
生成时间：${new Date().toLocaleString("zh-CN")}｜官鸥黑客松 2026 原型`;

$("report").scrollIntoView({ behavior: "smooth", block: "nearest"});
}

function showTab(tab) {
activeTab = tab;
document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === tab));
$("rCopy").textContent = currentCopy[tab];
}

document.querySelectorAll(".tab").forEach(t => t.onclick = () => showTab(t.dataset.tab));
$("goBtn").onclick = generate;
$("randBtn").onclick = () => { fillForm(SAMPLES[Math.floor(Math.random() * SAMPLES.length)]); generate();};
$("copyBtn").onclick = async () => {
try { await navigator.clipboard.writeText($("rCopy").textContent); $("copyBtn").textContent = "已复制 ✓";}
catch (e) { $("copyBtn").textContent = "复制失败，请手动选中";}
setTimeout(() => $("copyBtn").textContent = "复制", 1500);
};
$("saveBtn").onclick = () => {
const blob = new Blob([lastReportText], { type: "text/plain;charset=utf-8"});
const a = document.createElement("a");
a.href = URL.createObjectURL(blob);
a.download = "选品报告-" + ($("pName").value.trim() || "商品") + ".txt";
a.click();
URL.revokeObjectURL(a.href);
};

// 回车生成
$("pName").addEventListener("keydown", e => { if (e.key === "Enter") generate();});
})();
