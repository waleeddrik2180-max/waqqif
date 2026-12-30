const S = window.STORE, $ = (q) => document.querySelector(q);
const sign = $("#shop"), shopName = () => sign.value.trim().replace(/\s+/g, " ");

// بدون رقم يفتح واتساب ويخليك تختار الشخص، عشان تجرب الزر قبل ما تحط رقمك
const waLink = (ask, shop, form) => {
  const lines = [`السلام عليكم، ${ask}`];
  if (shop || form) lines.push(`اسم محلي: ${shop}`);
  if (form) lines.push("نوع المحل: ", "منتجاتي الثلاثة: ");
  return `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`;
};
console.assert(decodeURIComponent(waLink("أ&ب", "س#1")).endsWith("أ&ب\nاسم محلي: س#1"), "رابط الواتساب خربان");
console.assert(/^(\d{10,15})?$/.test(S.whatsapp), "رقم الواتساب لازم يكون أرقام فقط بصيغة دولية");

$("#missing").hidden = !!S.whatsapp;
$("#delivery").textContent = S.delivery;
$("#shops").innerHTML = S.shops.map((s) => `
  <article class="shop" style="--c:${s.color};--d:${s.dark}">
    <div class="up"><i></i><i></i><i></i></div>
    <h3 class="board"><span class="letters">${s.sign}</span></h3>
    <div class="awning"></div>
    <div class="window" data-media="${s.media}" data-title="${s.title}"></div>
    <div class="info">
      <p class="tag">${s.tag}</p>
      <h4>${s.title}</h4>
      <p>${s.about}</p>
      <p class="price"><b>${s.price}</b> ريال</p>
      <a class="wa"${s.form ? " data-form" : ""} data-ask="${s.ask}">أبي مثله</a>
    </div>
    <div class="spill"></div>
  </article>`).join("");

// نفس الكلام مكرر مرتين عشان الشريط يلف بدون ما ينقطع
$("#ticker span").textContent = `${S.ticker.join(" ★ ")} ★ `.repeat(4);
$("#ticker").onclick = (e) => e.currentTarget.classList.toggle("off");

document.querySelectorAll(".wa").forEach((a) => {
  a.target = "_blank";
  a.rel = "noopener";
});
const links = () => document.querySelectorAll(".wa").forEach((a) => (a.href = waLink(a.dataset.ask, shopName(), "form" in a.dataset)));

// الحروف تصغر لين يدخل الاسم كامل في اللوحة
const pen = document.createElement("canvas").getContext("2d");
function fit(text = sign.value || sign.placeholder) {
  sign.style.fontSize = "";
  const css = getComputedStyle(sign), max = parseFloat(css.fontSize);
  pen.font = `${max}px Lalezar`;
  const room = sign.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
  sign.style.fontSize = `${Math.min(max, (max * room) / pen.measureText(text).width)}px`;
}
let bulbs;
sign.addEventListener("input", () => {
  sign.dir = sign.value ? "auto" : "rtl";
  fit();
  links();
  $("#signWa").hidden = !shopName();
  preview();
  $("#board").classList.add("lit");
  clearTimeout(bulbs);
  bulbs = setTimeout(() => $("#board").classList.remove("lit"), 2500);
});
bulbs = setTimeout(() => $("#board").classList.remove("lit"), 4000);
sign.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  sign.blur();
  if (shopName()) $("#show").scrollIntoView({ block: "center", behavior: "smooth" });
});

// لقطة الختام باسم محل الزبون بدل الفيديو
function preview() {
  const name = shopName(), v = $("#show video");
  $("#mine").hidden = !name;
  $("#mineName").textContent = name;
  $("#mineBar").textContent = name;
  pen.font = "62px Lalezar";
  $("#mineLine").style.fontSize = `${Math.min(62, (62 * 250) / pen.measureText(`من ${name}`).width)}px`;
  if (name) v.pause();
  else if (v.muted && v.autoplay) v.play().catch(() => {});
}
addEventListener("resize", () => fit());
document.fonts.load("40px Lalezar", "اسم").then(() => fit());
links();

// واجهات العرض: ضغطة تشغّل بالصوت، وواحد بس يشتغل
const videos = [...document.querySelectorAll(".window")].map((w) => {
  const auto = "auto" in w.dataset && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  w.innerHTML = `<video playsinline loop preload="none" poster="media/${w.dataset.media}.jpg" src="media/${w.dataset.media}.mp4"></video>
    <button type="button" aria-label="شغّل ${w.dataset.title} بالصوت"><span>${auto ? "شغّل الصوت" : "شغّل الإعلان"}</span></button>`;
  const v = w.firstChild, b = w.lastElementChild;
  if (auto) { v.muted = v.autoplay = true; v.play().catch(() => {}); }
  b.onclick = () => {
    videos.forEach((o) => o !== v && o.pause());
    if (v.muted) v.currentTime = 0;
    v.muted = false;
    v.controls = true;
    b.hidden = true;
    v.play();
    v.focus();
  };
  v.onplay = () => videos.forEach((o) => o !== v && o.pause());
  return v;
});

// الإعلان يوقف إذا نزل عنه الزائر، وإعلان الواجهة الصامت يرجع لحاله
const watch = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
  if (!isIntersecting) v.pause();
  else if (v.autoplay && v.muted && $("#mine").hidden && videos.every((o) => o.paused)) v.play().catch(() => {});
}));
videos.forEach((v) => watch.observe(v));

// الهامش السفلي الكبير يخلي الزر الثابت يظهر بس إذا زر الواجهة صار فوق الشاشة
new IntersectionObserver(([e]) => ($("#stick").hidden = e.isIntersecting), { rootMargin: "0px 0px 99999px 0px" }).observe($("#heroWa"));

// أي قسم برا الشاشة تتوقف حركته، عشان بطارية الجوال
const away = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("away", !e.isIntersecting)));
document.querySelectorAll(".front, .ticker, .street, .road").forEach((s) => away.observe(s));

if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  // الحروف المجسمة تلف مع الماوس، وعلى الجوال مع النزول
  // الظل ينرسم من جديد مع كل لفة، فنلف بس اللوحات اللي قدام الزائر وبدرجات
  const shown = new Set();
  const near = new IntersectionObserver((es) => es.forEach((e) => shown[e.isIntersecting ? "add" : "delete"](e.target)));
  document.querySelectorAll(".letters").forEach((l) => near.observe(l));
  let turn = 0, queued = false;
  const spin = (t) => {
    t = Math.round(t * 12) / 12;
    if (t === turn) return;
    turn = t;
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; shown.forEach((l) => l.style.setProperty("--t", turn.toFixed(2))); });
  };
  addEventListener("pointermove", (e) => e.pointerType === "mouse" && spin(1 - (2 * e.clientX) / innerWidth));
  addEventListener("scroll", () => spin(Math.sin(scrollY / 170)), { passive: true });

  // العناوين تتحرك كلمة كلمة، لأن الحروف العربية ما تنفصل
  const seen = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.replace("wait", "go"); seen.unobserve(e.target); }
  }), { rootMargin: "0px 0px -12% 0px" });
  document.querySelectorAll("h1, h2").forEach((h) => {
    h.innerHTML = h.textContent.split(" ").map((w, i) => `<span style="--w:${(0.56 * (1 - 0.75 ** i)).toFixed(2)}s"><span>${w}</span></span>`).join(" ");
  });
  document.querySelectorAll("h1, h2, .road li").forEach((h) => { h.classList.add("wait"); seen.observe(h); });

  // اللوحة تكتب أسماء محلات لحالها، وتوقف أول ما الزبون يضغط عليها
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const mine = () => document.activeElement === sign || sign.value;
  const write = async (name, n, ms) => {
    if (mine()) return;
    sign.placeholder = name.slice(0, n) || " ";
    fit(name);
    await wait(ms);
  };
  sign.addEventListener("focus", () => { sign.placeholder = S.signNames[0]; fit(); });
  (async () => {
    for (let k = 0; ; k = (k + 1) % S.signNames.length) {
      const name = S.signNames[k];
      if (k || sign.placeholder !== name) for (let n = 1; n <= name.length; n++) await write(name, n, 95);
      await wait(k ? 1500 : 2600);
      for (let n = name.length - 1; n >= 0; n--) await write(name, n, 45);
      while (mine() || document.hidden || $(".front").classList.contains("away")) await wait(400);
    }
  })();

  // المحلات تبدأ مطفية، وكل محل تشتغل أنواره أول ما توصله
  const on = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.replace("dark", "wake");
    on.unobserve(e.target);
  }), { rootMargin: "0px 0px -35% 0px" });
  document.querySelectorAll(".shop").forEach((s) => { s.classList.add("dark"); on.observe(s); });
}
