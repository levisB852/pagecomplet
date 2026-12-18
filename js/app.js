// ============================================================
// 1. ALTURA DINAMICA DEL NAV
// ============================================================
(function setNavHeight() {
  const nav = document.querySelector(".nav");
  if (!nav) return;

  const set = () => {
    const h = nav.getBoundingClientRect().height;
    document.documentElement.style.setProperty("--nav-h", `${Math.round(h)}px`);
  };

  set();
  window.addEventListener("resize", set);
})();

// ============================================================
// 2. ANO DINAMICO
// ============================================================
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();
const appT = window.iadsderI18n?.t || (value => value);
const appLanguage = window.iadsderI18n?.language?.() || "es";

// Estado comun del contenido administrable. Admite borradores y, cuando los
// campos existen, fechas automaticas de publicacion y retiro.
function isPublished(item) {
  if (!item || item.published === false) return false;

  const now = Date.now();
  const publishAt = item.publishAt ? new Date(item.publishAt).getTime() : NaN;
  const unpublishAt = item.unpublishAt ? new Date(item.unpublishAt).getTime() : NaN;

  if (Number.isFinite(publishAt) && publishAt > now) return false;
  if (Number.isFinite(unpublishAt) && unpublishAt <= now) return false;
  return true;
}

// Sirve miniaturas más ligeras en producción sin alterar las fotografías
// originales usadas por el visor a pantalla completa.
function optimizedLocalImage(source, width, height) {
  const value = String(source || "").trim();
  if (!value || !value.startsWith("/") || value.startsWith("//")) return value;
  if (["localhost", "127.0.0.1"].includes(location.hostname)) return value;
  const size = `&w=${width}${height ? `&h=${height}&fit=cover` : ""}`;
  return `/.netlify/images?url=${encodeURIComponent(value)}${size}&q=78`;
}

// ============================================================
// 3. MENU MOVIL
// ============================================================
const menuBtn = document.getElementById("menuBtn");
const mobileMenu = document.getElementById("mobileMenu");

function setMobileMenu(open) {
  if (!menuBtn || !mobileMenu) return;
  mobileMenu.toggleAttribute("hidden", !open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
}

if (menuBtn && mobileMenu) {
  menuBtn.addEventListener("click", () => {
    setMobileMenu(mobileMenu.hasAttribute("hidden"));
  });

  document.addEventListener("click", event => {
    if (mobileMenu.hasAttribute("hidden")) return;
    if (!mobileMenu.contains(event.target) && !menuBtn.contains(event.target)) setMobileMenu(false);
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !mobileMenu.hasAttribute("hidden")) {
      setMobileMenu(false);
      menuBtn.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 960) setMobileMenu(false);
  });
}

// ============================================================
// 4.5 VERSICULO, DESCARGAS Y AJUSTES EDITABLES
// ============================================================
(function siteEditableContent() {
  function setText(id, value) {
    const el = document.getElementById(id);
    if (el && value) el.textContent = value;
  }

  function setMeta(selector, attr, value) {
    const el = document.querySelector(selector);
    if (el && value) el.setAttribute(attr, value);
  }

  fetch("/data/versiculo.json")
    .then(res => res.ok ? res.json() : Promise.reject(new Error("Sin versiculo.json")))
    .then(data => {
      if (!isPublished(data)) {
        document.getElementById("versiculo")?.setAttribute("hidden", "");
        return;
      }

      setText("verseText", appT(data.text));
      setText("verseReference", data.reference);
      setText("verseNote", appT(data.note));
    })
    .catch(() => {});

  fetch("/data/ajustes.json")
    .then(res => res.ok ? res.json() : Promise.reject(new Error("Sin ajustes.json")))
    .then(data => {
      const seo = data.seo || {};

      if (seo.title) {
        const translatedTitle = appLanguage === "en"
          ? "Iglesia Adventista de Dios del Séptimo Día en Reforma"
          : seo.title;
        document.title = `${translatedTitle} | iadsder.org`;
        setMeta('meta[property="og:title"]', "content", translatedTitle);
        setMeta('meta[name="twitter:title"]', "content", translatedTitle);
      }

      if (seo.description) {
        const translatedDescription = appLanguage === "en"
          ? "Official IADSDER website with hymnal, live radio, videos, local churches, resources and contact information in El Salvador."
          : seo.description;
        setMeta('meta[name="description"]', "content", translatedDescription);
        setMeta('meta[property="og:description"]', "content", translatedDescription);
        setMeta('meta[name="twitter:description"]', "content", translatedDescription);
      }

      if (seo.image) {
        setMeta('meta[property="og:image"]', "content", seo.image);
        setMeta('meta[name="twitter:image"]', "content", seo.image);
      }
    })
    .catch(() => {});
})();

// ============================================================
// 5. ANIMACIONES REVEAL
// ============================================================
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.14 });

document.querySelectorAll("[data-reveal]").forEach(el => revealObserver.observe(el));

// ============================================================
// 6. BOTON VOLVER ARRIBA
// ============================================================
const toTop = document.getElementById("toTop");

window.addEventListener("scroll", () => {
  if (!toTop) return;
  toTop.style.display = window.scrollY > 800 ? "inline-flex" : "none";
}, { passive: true });

if (toTop) {
  toTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// ============================================================
// 7. ENLACE ACTIVO SEGUN SECCION
// ============================================================
const sections = document.querySelectorAll("section[id]");
const navLinks = document.querySelectorAll(".nav-links a, #mobileMenu a");
const linkById = {};

navLinks.forEach(a => {
  const id = a.getAttribute("href")?.replace("#", "");
  if (id) linkById[id] = a;
});

const rootMarginTop = getComputedStyle(document.documentElement).getPropertyValue("--nav-h") || "64px";

const spy = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    const id = entry.target.id;
    if (entry.isIntersecting && linkById[id]) {
      navLinks.forEach(l => l.classList.remove("active"));
      linkById[id].classList.add("active");
    }
  });
}, {
  rootMargin: `-${rootMarginTop.trim()} 0px -60% 0px`,
  threshold: 0.1
});

sections.forEach(section => spy.observe(section));

// ============================================================
// 8. CERRAR MENU MOVIL AL HACER CLICK
// ============================================================
document.querySelectorAll("#mobileMenu a").forEach(a => {
  a.addEventListener("click", () => {
    if (mobileMenu && !mobileMenu.hasAttribute("hidden")) setMobileMenu(false);
  });
});

// ============================================================
// 9. CLICK EN MARCA PARA SUBIR
// ============================================================
const brandTop = document.getElementById("brandTop");
if (brandTop) {
  brandTop.addEventListener("click", (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// ============================================================
// 10. NAV INTELIGENTE
// ============================================================
(function smartNav() {
  const nav = document.querySelector(".nav");
  if (!nav) return;

  let lastY = window.scrollY;
  let ticking = false;
  const downHideStart = 80;
  const minDelta = 8;

  function onScroll() {
    const y = window.scrollY;
    const delta = y - lastY;
    const menuOpen = mobileMenu && !mobileMenu.hasAttribute("hidden");

    if (Math.abs(delta) > minDelta && !menuOpen) {
      const goingDown = delta > 0;

      if (goingDown && y > downHideStart) {
        nav.classList.add("nav--hidden");
      } else {
        nav.classList.remove("nav--hidden");
      }

      lastY = y;
    }

    ticking = false;
  }

  window.addEventListener("scroll", () => {
    if (!ticking) {
      window.requestAnimationFrame(onScroll);
      ticking = true;
    }
  }, { passive: true });
})();

// ============================================================
// 11. TOGGLE MAPAS FILIALES
// ============================================================
document.querySelectorAll(".toggle-map").forEach(btn => {
  btn.addEventListener("click", () => {
    const card = btn.closest(".filial-card");
    if (!card) return;

    const map = card.querySelector(".filial-map");
    if (!map) return;

    const isHidden = map.hasAttribute("hidden");

    if (isHidden) {
      map.removeAttribute("hidden");
      btn.textContent = window.iadsderI18n?.t("Ocultar ubicación") || "Ocultar ubicacion";
      btn.setAttribute("aria-expanded", "true");
    } else {
      map.setAttribute("hidden", "");
      btn.textContent = window.iadsderI18n?.t("Ver ubicación") || "Ver ubicacion";
      btn.setAttribute("aria-expanded", "false");
    }
  });
});

// ============================================================
// 12. NETLIFY FORM
// ============================================================
(function netlifyAjaxContact() {
  const form = document.getElementById("contactForm");
  const msg = document.getElementById("formMsg");
  if (!form || !msg) return;

  function setDisabled(disabled) {
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = disabled;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    msg.textContent = appT("Enviando...");
    setDisabled(true);

    const body = new URLSearchParams(new FormData(form)).toString();

    try {
      const res = await fetch("/.netlify/forms", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body
      });

      const ok = res.ok || (res.status >= 300 && res.status < 400);

      if (ok) {
        msg.textContent = appLanguage === "en"
          ? "Message sent successfully. Thank you for writing to us."
          : "Mensaje enviado correctamente. Gracias por escribirnos.";
        form.reset();
      } else {
        msg.textContent = appLanguage === "en"
          ? `The message could not be sent (code ${res.status}). Please try again later.`
          : `No se pudo enviar (codigo ${res.status}). Intenta mas tarde.`;
      }
    } catch (err) {
      msg.textContent = appLanguage === "en"
        ? "Connection error. Please try again."
        : "Error de conexion. Intenta nuevamente.";
    } finally {
      setDisabled(false);
    }
  });
})();

// ============================================================
// 12.5 COMENTARIOS MODERADOS
// ============================================================
(function moderatedComments() {
  const form = document.getElementById("commentForm");
  const formMsg = document.getElementById("commentFormMsg");
  const list = document.getElementById("commentsList");
  const commentsConfig = window.IADSDER_COMMENTS || {};
  const supabaseReady = Boolean(
    commentsConfig.supabaseUrl &&
    commentsConfig.publishableKey &&
    !commentsConfig.supabaseUrl.startsWith("__") &&
    !commentsConfig.publishableKey.startsWith("__")
  );

  function text(es, en) {
    return appLanguage === "en" ? en : es;
  }

  function showEmpty(message) {
    if (!list) return;
    list.replaceChildren();
    const empty = document.createElement("p");
    empty.className = "card comment-empty";
    empty.textContent = message;
    list.append(empty);
  }

  function formatDate(value) {
    if (!value) return "";
    const date = new Date(value.length <= 10 ? `${value}T12:00:00` : value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(appLanguage === "en" ? "en-US" : "es-SV", {
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(date);
  }

  function renderComment(item) {
    const article = document.createElement("article");
    article.className = "card comment-card";

    const quote = document.createElement("blockquote");
    quote.textContent = item.comentario;

    const footer = document.createElement("footer");
    const avatar = document.createElement("span");
    avatar.className = "comment-card__avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = String(item.nombre || "?").trim().charAt(0).toUpperCase();

    const identity = document.createElement("span");
    identity.className = "comment-card__identity";
    const author = document.createElement("strong");
    author.textContent = item.nombre;
    identity.append(author);

    const details = [item.filial, formatDate(item.fecha)].filter(Boolean);
    if (details.length) {
      const meta = document.createElement("span");
      meta.className = "comment-card__meta";
      meta.textContent = details.join(" · ");
      identity.append(meta);
    }

    footer.append(avatar, identity);

    article.append(quote, footer);
    return article;
  }

  function loadComments() {
    if (!list) return;
    const request = supabaseReady
      ? fetch(`${commentsConfig.supabaseUrl}/rest/v1/comments?select=id,nombre,filial,comentario,approved_at&status=eq.approved&order=approved_at.desc`, {
          cache: "no-store",
          headers: { apikey: commentsConfig.publishableKey }
        }).then(response => response.ok ? response.json() : Promise.reject(new Error("comments unavailable")))
      : fetch("/data/comentarios.json", { cache: "no-store" })
          .then(response => response.ok ? response.json() : Promise.reject(new Error("comments unavailable")))
          .then(data => Array.isArray(data.comentarios) ? data.comentarios : []);

    request
      .then(data => {
        const comments = (Array.isArray(data) ? data : [])
          .filter(item => item && item.published !== false && item.nombre && item.comentario)
          .map(item => ({ ...item, fecha: item.approved_at || item.fecha }));

        if (!comments.length) {
          showEmpty(text("Todavía no hay comentarios publicados.", "There are no published comments yet."));
          return;
        }

        list.replaceChildren(...comments.map(renderComment));
      })
      .catch(() => showEmpty(text(
        "No fue posible cargar los comentarios en este momento.",
        "Comments could not be loaded right now."
      )));
  }
  loadComments();
  window.setInterval(() => {
    if (!document.hidden) loadComments();
  }, 30000);
  window.addEventListener("focus", loadComments);

  if (!form || !formMsg) return;

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    if (button) button.disabled = true;
    formMsg.textContent = text("Enviando comentario...", "Sending comment...");

    try {
      const formData = new FormData(form);
      if (supabaseReady) {
        const response = await fetch(`${commentsConfig.supabaseUrl}/rest/v1/comments`, {
          method: "POST",
          headers: {
            apikey: commentsConfig.publishableKey,
            "Content-Type": "application/json",
            Prefer: "return=minimal"
          },
          body: JSON.stringify({
            nombre: String(formData.get("nombre") || "").trim(),
            filial: String(formData.get("filial") || "").trim() || null,
            comentario: String(formData.get("comentario") || "").trim()
          })
        });
        if (!response.ok) throw new Error(`Supabase ${response.status}`);
      }

      // Netlify conserva el correo en privado y puede enviar la notificación.
      // La moderación y publicación pública se hacen en Supabase sin despliegues.
      fetch("/.netlify/forms", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(formData).toString()
      }).catch(() => {});

      form.reset();
      formMsg.textContent = text(
        "Comentario enviado. Lo revisaremos antes de publicarlo.",
        "Comment sent. We will review it before publishing."
      );
    } catch (error) {
      formMsg.textContent = text(
        "No se pudo enviar el comentario. Intenta nuevamente.",
        "The comment could not be sent. Please try again."
      );
    } finally {
      if (button) button.disabled = false;
    }
  });
})();

// ============================================================
// 13. VIDEOS YOUTUBE
// ============================================================
(function liveBroadcast() {
  const section = document.getElementById('transmision');
  const grid = document.getElementById('liveGrid');
  const heading = document.getElementById('liveHeading');
  const description = document.getElementById('liveDescription');
  if (!section || !grid) return;

  function youtubeIdFromUrl(value) {
    try {
      const url = new URL(value);
      if (url.hostname.includes('youtu.be')) return url.pathname.split('/').filter(Boolean)[0] || '';
      if (url.pathname.startsWith('/live/') || url.pathname.startsWith('/shorts/') || url.pathname.startsWith('/embed/')) {
        return url.pathname.split('/').filter(Boolean)[1] || '';
      }
      return url.searchParams.get('v') || '';
    } catch (error) {
      return '';
    }
  }

  function getEmbedUrl(platform, sourceUrl) {
    if (platform === 'facebook') {
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(sourceUrl)}&show_text=false&autoplay=false`;
    }
    const videoId = youtubeIdFromUrl(sourceUrl);
    return videoId ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&modestbranding=1` : '';
  }

  function createLiveCard(platform, sourceUrl) {
    const embedUrl = getEmbedUrl(platform, sourceUrl);
    if (!embedUrl) return null;
    const platformName = platform === 'facebook' ? 'Facebook Live' : 'YouTube Live';
    const article = document.createElement('article');
    article.className = `live-card live-card--${platform}`;
    article.innerHTML = `
      <div class="live-frame">
        <iframe title="${platformName} de IADSDER" src="${embedUrl}" allow="autoplay; encrypted-media; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe>
      </div>
      <div class="live-card__footer">
        <div>
          <strong>${platformName}</strong>
          <p>Transmisión oficial</p>
        </div>
        <a class="btn btn-primary" href="${sourceUrl}" target="_blank" rel="noopener">Abrir en ${platform === 'facebook' ? 'Facebook' : 'YouTube'}</a>
      </div>`;
    return article;
  }

  fetch('/data/en-vivo.json', { cache: 'no-cache' })
    .then(response => response.ok ? response.json() : Promise.reject(new Error('Sin configuración de transmisión')))
    .then(data => {
      if (data.published !== true) return;

      const streams = [
        { platform: 'youtube', url: String(data.youtubeUrl || '').trim() },
        { platform: 'facebook', url: String(data.facebookUrl || '').trim() }
      ];

      // Compatibilidad con la primera versión, que guardaba una sola plataforma.
      if (!streams.some(stream => stream.url) && data.url) {
        streams.push({ platform: data.platform === 'facebook' ? 'facebook' : 'youtube', url: String(data.url).trim() });
      }

      const cards = streams.filter(stream => stream.url).map(stream => createLiveCard(stream.platform, stream.url)).filter(Boolean);
      if (!cards.length) return;

      heading.textContent = appT(data.title || 'Transmisión en vivo');
      description.textContent = appT(data.description || 'Acompáñanos en nuestra transmisión.');
      grid.replaceChildren(...cards);
      grid.classList.toggle('live-grid--single', cards.length === 1);
      section.hidden = false;
    })
    .catch(error => console.info('Transmisión en vivo no disponible:', error.message));
})();

(function youtubeCards() {
  const modal = document.getElementById("videoModal");
  const frame = document.getElementById("videoFrame");
  const titleEl = document.getElementById("videoTitle");
  const openYtBtn = document.getElementById("videoOpenYoutube");

  if (!modal || !frame || !titleEl || !openYtBtn) return;

  function getWebUrl(id) {
    return `https://www.youtube.com/watch?v=${id}`;
  }

  function getAppUrl(id) {
    return `youtube://watch?v=${id}`;
  }

  function openModal(id, title = "") {
    frame.src = `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;
    titleEl.textContent = title || "Video";
    openYtBtn.href = getWebUrl(id);

    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    frame.src = "";
    document.body.style.overflow = "";
  }

  function tryOpenYoutubeApp(id) {
    const appUrl = getAppUrl(id);
    const webUrl = getWebUrl(id);

    window.location.href = appUrl;

    setTimeout(() => {
      window.open(webUrl, "_blank", "noopener");
    }, 700);
  }

  function renderVideoCards(videos) {
    const grid = document.getElementById("videoGrid");
    if (!grid || !Array.isArray(videos) || videos.length === 0) return;

    const publishedVideos = videos.filter(isPublished);
    if (!publishedVideos.length) return;

    const t = window.iadsderI18n?.t || (value => value);
    grid.innerHTML = publishedVideos.map(video => `
      <article class="card video-card"
               data-youtube-id="${video.id}"
               data-title="${video.title || "Video"}">
        <div class="video-thumb">
          <img src="https://img.youtube.com/vi/${video.id}/hqdefault.jpg" alt="${video.title || "Video"}" loading="lazy">
          <button class="video-play" type="button" aria-label="${t("Reproducir video")}">&#9658;</button>
        </div>

        <h3>${video.title || "Video"}</h3>
        <p class="muted">${t(video.description || "Mensaje para fortalecer la fe.")}</p>

        <div class="video-actions">
          <button class="btn btn-primary video-open" type="button">${t("Reproducir aquí")}</button>
          <a class="btn btn-ghost video-youtube" href="${getWebUrl(video.id)}" target="_blank" rel="noopener">${t("Abrir en YouTube")}</a>
        </div>
      </article>
    `).join("");
  }

  fetch("/data/videos.json")
    .then(res => res.ok ? res.json() : Promise.reject(new Error("Sin videos.json")))
    .then(data => renderVideoCards(Array.isArray(data) ? data : data.videos))
    .catch(() => {});

  document.querySelectorAll(".video-card").forEach(card => {
    const id = card.getAttribute("data-youtube-id");
    const ytLink = card.querySelector(".video-youtube");

    if (ytLink && id) {
      ytLink.href = getWebUrl(id);
    }
  });

  document.addEventListener("click", (e) => {
    const card = e.target.closest(".video-card");
    if (!card) return;

    const id = card.getAttribute("data-youtube-id");
    const title = card.getAttribute("data-title") || "Video";

    if (e.target.closest(".video-open") || e.target.closest(".video-play")) {
      openModal(id, title);
      return;
    }

    const ytLink = e.target.closest(".video-youtube");
    if (ytLink) {
      e.preventDefault();
      tryOpenYoutubeApp(id);
    }
  });

  openYtBtn.addEventListener("click", (e) => {
    const currentSrc = frame.src;
    const match = currentSrc.match(/embed\/([^?]+)/);

    if (!match) return;

    e.preventDefault();
    const id = match[1];
    tryOpenYoutubeApp(id);
  });

  modal.addEventListener("click", (e) => {
    if (e.target.matches("[data-close]")) {
      closeModal();
    }
  });

  window.addEventListener("keydown", (e) => {
    if (!modal.hidden && e.key === "Escape") {
      closeModal();
    }
  });
})();

// ============================================================
// 14. RADIO CON RECONEXION AUTOMATICA
// ============================================================
(function radioPlayer() {

  const audio = document.getElementById("radioAudio");
  const btn = document.getElementById("radioToggle");
  const vol = document.getElementById("radioVol");
  const status = document.getElementById("radioStatus");

  if (!audio || !btn || !vol || !status) return;

  const card = btn.closest(".radio-card");
  const STREAM_URL = "https://stream.zeno.fm/rghmon0t9xauv";
  const MAX_RECONNECT_ATTEMPTS = 6;
  const BUFFER_TIMEOUT = 15000;
  const radioText = (es, en) => appLanguage === "en" ? en : es;

  let userWantsRadio = false;
  let reconnectAttempts = 0;
  let reconnectTimer = null;
  let bufferTimer = null;

  function setUI(playing) {
    btn.textContent = playing ? appT("Pausar") : appT("Reproducir");
    btn.setAttribute("aria-pressed", playing ? "true" : "false");

    if (card) {
      card.classList.toggle("is-playing", playing);
    }
  }

  function getStreamUrl() {
    return STREAM_URL + "?nocache=" + Date.now();
  }

  function clearReconnectTimer() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function clearBufferTimer() {
    if (bufferTimer) {
      clearTimeout(bufferTimer);
      bufferTimer = null;
    }
  }

  function waitForSignal() {
    clearBufferTimer();
    bufferTimer = setTimeout(() => {
      bufferTimer = null;
      scheduleReconnect(radioText("La señal tardó demasiado.", "The stream took too long."));
    }, BUFFER_TIMEOUT);
  }

  async function startRadio() {
    clearReconnectTimer();
    clearBufferTimer();
    status.textContent = reconnectAttempts > 0
      ? radioText(`Reconectando... intento ${reconnectAttempts} de ${MAX_RECONNECT_ATTEMPTS}.`, `Reconnecting... attempt ${reconnectAttempts} of ${MAX_RECONNECT_ATTEMPTS}.`)
      : radioText("Conectando...", "Connecting...");

    audio.src = getStreamUrl();
    audio.load();
    await audio.play();

    reconnectAttempts = 0;
    setUI(true);
    status.textContent = radioText("Reproduciendo en vivo.", "Playing live.");
  }

  function stopRadio() {
    userWantsRadio = false;
    clearReconnectTimer();
    clearBufferTimer();
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    reconnectAttempts = 0;
    setUI(false);
    status.textContent = radioText("Pausado.", "Paused.");
  }

  function scheduleReconnect(reason = "Se corto la transmision.") {
    if (!userWantsRadio || reconnectTimer) return;

    clearBufferTimer();

    if (!navigator.onLine) {
      status.textContent = radioText("Sin internet. Se intentara reconectar cuando vuelva la conexion.", "No internet connection. The radio will reconnect when the connection returns.");
      return;
    }

    if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      setUI(false);
      status.textContent = radioText("No se pudo reconectar. Presiona reproducir otra vez.", "Unable to reconnect. Press play to try again.");
      return;
    }

    reconnectAttempts += 1;
    const reconnectDelay = Math.min(3000 * reconnectAttempts, 9000);
    const reconnectSeconds = reconnectDelay / 1000;
    setUI(false);
    status.textContent = appLanguage === "en"
      ? `${reason} Reconnecting in ${reconnectSeconds} seconds...`
      : `${reason} Reconectando en ${reconnectSeconds} segundos...`;

    reconnectTimer = setTimeout(async () => {
      reconnectTimer = null;

      try {
        await startRadio();
      } catch (error) {
        if (error?.name === "NotAllowedError") {
          userWantsRadio = false;
          setUI(false);
          status.textContent = radioText("El celular bloqueó la reproducción automática. Presiona Reproducir otra vez.", "Your device blocked automatic playback. Press Play again.");
          return;
        }
        scheduleReconnect(radioText("Aún no hay señal.", "The stream is still unavailable."));
      }
    }, reconnectDelay);
  }

  // BOTON PLAY / PAUSE
  btn.addEventListener("click", async () => {
    if (userWantsRadio && !audio.paused) {
      stopRadio();
      return;
    }

    userWantsRadio = true;
    reconnectAttempts = 0;

    try {
      await startRadio();
    } catch (error) {
      setUI(false);
      scheduleReconnect("No se pudo iniciar la radio.");
    }
  });

  // VOLUMEN
  vol.addEventListener("input", () => {
    audio.volume = Number(vol.value);
  });

  // ESTADOS
  audio.addEventListener("waiting", () => {
    if (!userWantsRadio) return;
    status.textContent = radioText("Cargando señal...", "Loading stream...");
    waitForSignal();
  });

  audio.addEventListener("playing", () => {
    clearReconnectTimer();
    clearBufferTimer();
    reconnectAttempts = 0;
    setUI(true);
    status.textContent = radioText("Reproduciendo en vivo.", "Playing live.");
  });

  audio.addEventListener("pause", () => {
    if (!userWantsRadio && !audio.ended) {
      status.textContent = radioText("Pausado.", "Paused.");
    }
  });

  audio.addEventListener("stalled", () => {
    if (!userWantsRadio) return;
    status.textContent = radioText("La señal está lenta; esperando audio...", "The stream is slow; waiting for audio...");
    waitForSignal();
  });

  audio.addEventListener("ended", () => {
    scheduleReconnect("La transmision finalizo.");
  });

  audio.addEventListener("error", () => {
    if (!userWantsRadio) return;
    const mediaError = audio.error?.code;
    const reason = mediaError === 2
      ? radioText("La conexión con la radio se interrumpió.", "The radio connection was interrupted.")
      : radioText("Error en la transmisión.", "Stream error.");
    scheduleReconnect(reason);
  });

  window.addEventListener("online", async () => {
    if (!userWantsRadio || !audio.paused) return;

    reconnectAttempts = 0;
    try {
      await startRadio();
    } catch (error) {
      scheduleReconnect("Volvio internet, pero aun no conecta la radio.");
    }
  });

  window.addEventListener("offline", () => {
    if (userWantsRadio) {
      clearReconnectTimer();
      clearBufferTimer();
      setUI(false);
      status.textContent = radioText("Sin internet. La radio se reconectara al volver la conexion.", "No internet connection. The radio will reconnect when the connection returns.");
    }
  });

})();

// ============================================================
// 15. BUSCADOR FILIALES
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("filialSearch");
  const clear = document.getElementById("filialClear");
  const countEl = document.getElementById("filialCount");
  const emptyEl = document.getElementById("filialEmpty");
  const departmentSelect = document.getElementById("filialDepartment");
  const circuitSelect = document.getElementById("filialCircuit");

  if (!input || !clear || !countEl || !emptyEl) return;

  let activeZone = "all";
  let activeCircuit = "all";
  let cards = [];
  let index = [];
  const language = window.iadsderI18n?.language?.() || "es";

  function normalize(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  function zoneFor(text) {
    if (/chapeltique|san miguel|rio frio/.test(text)) return "san miguel";
    if (/gualococti|sesori|boquin|san nicolas|los fuentes|el tablon/.test(text)) return "morazan";
    if (/sensuntepeque|san juan/.test(text)) return "cabanas";
    if (/cojutepeque/.test(text)) return "cuscatlan";
    if (/zapotitan|apancino|apulo|los guzman/.test(text)) return "la libertad";
    return "";
  }

  function buildIndex() {
    cards = Array.from(document.querySelectorAll("article.filial-card"));
    cards.forEach(card => card.classList.remove("is-hidden"));
    index = cards.map(card => {
      const text = normalize(card.innerText || card.textContent || "");
      return {
        card,
        text,
        zone: normalize(card.dataset.zone || "") || zoneFor(text),
        circuit: String(card.dataset.circuit || "")
      };
    });
  }

  function updateUI(visible) {
    countEl.textContent = language === "en"
      ? `Showing ${visible} of ${cards.length} churches.`
      : `Mostrando ${visible} de ${cards.length} filiales.`;
    emptyEl.style.display = visible === 0 ? "block" : "none";
  }

  function applyFilter(value) {
    const q = normalize(value).trim();
    let visible = 0;

    index.forEach(({ card, text, zone, circuit }) => {
      const matchText = q === "" || text.includes(q);
      const matchZone = activeZone === "all" || zone === activeZone || text.includes(activeZone);
      const matchCircuit = activeCircuit === "all"
        || (activeCircuit === "unassigned" ? !circuit : circuit === activeCircuit);
      const match = matchText && matchZone && matchCircuit;
      card.classList.toggle("is-hidden", !match);
      if (match) visible++;
    });

    updateUI(visible);
  }

  buildIndex();

  if (!cards.length) {
    countEl.textContent = language === "en"
      ? "No churches were found on this page."
      : "No se encontraron filiales en esta pagina.";
    return;
  }

  const initialQuery = new URLSearchParams(window.location.search).get("q") || "";
  input.value = initialQuery;
  applyFilter(initialQuery);
  if (initialQuery) document.getElementById("filialSearch")?.scrollIntoView({ block: "center" });

  window.__refreshFilialSearch = () => {
    buildIndex();
    applyFilter(input.value);
  };

  input.addEventListener("input", () => applyFilter(input.value));

  clear.addEventListener("click", () => {
    input.value = "";
    activeZone = "all";
    activeCircuit = "all";
    if (departmentSelect) departmentSelect.value = "all";
    if (circuitSelect) circuitSelect.value = "all";
    input.focus();
    applyFilter("");
  });

  departmentSelect?.addEventListener("change", () => {
    activeZone = departmentSelect.value || "all";
    applyFilter(input.value);
  });

  circuitSelect?.addEventListener("change", () => {
    activeCircuit = circuitSelect.value || "all";
    applyFilter(input.value);
  });
});

// ============================================================
// 15.5 FILIALES DESDE ADMIN
// ============================================================
(function loadAdminFiliales() {
  const grid = document.querySelector(".filial-grid");
  if (!grid) return;
  const t = window.iadsderI18n?.t || (value => value);

  function assetPath(path) {
    const value = String(path || "").trim();
    if (!value) return "/img/Logo_IADSDER-1000.webp";
    if (/^(https?:)?\/\//.test(value) || value.startsWith("/")) return value;
    return `/${value}`;
  }

  function fallbackMap(item) {
    const query = [item.name, item.address].filter(Boolean).join(", ");
    return `https://www.google.com/maps?q=${encodeURIComponent(query || "El Salvador")}&output=embed`;
  }

  function embedMapUrl(value, item) {
    const savedValue = String(value || "").trim();
    if (!savedValue) return fallbackMap(item);

    // El administrador acepta tanto el URL como el iframe completo de Google Maps.
    const iframeSource = savedValue.match(/<iframe[^>]*\ssrc=["']([^"']+)["']/i);
    return iframeSource ? iframeSource[1] : savedValue;
  }

  function bindMapButton(card) {
    const btn = card.querySelector(".toggle-map");
    const map = card.querySelector(".filial-map");
    if (!btn || !map) return;

    btn.addEventListener("click", () => {
      const hidden = map.hasAttribute("hidden");
      if (hidden) {
        map.removeAttribute("hidden");
        btn.textContent = t("Ocultar ubicación");
        btn.setAttribute("aria-expanded", "true");
      } else {
        map.setAttribute("hidden", "");
        btn.textContent = t("Ver ubicación");
        btn.setAttribute("aria-expanded", "false");
      }
    });
  }

  function renderFilial(item) {
    const name = item.name || "Iglesia filial";
    const address = item.address || "Direccion por confirmar";
    const mapsUrl = item.mapsUrl || "#";
    const embedUrl = embedMapUrl(item.embedUrl, item);
    const image = assetPath(item.image);
    const galleryImages = [image, ...(Array.isArray(item.gallery) ? item.gallery : [])
      .map(entry => assetPath(typeof entry === "string" ? entry : entry?.image))]
      .filter((src, index, list) => src && list.indexOf(src) === index);
    const photoBadge = galleryImages.length > 1
      ? `<span class="filial-photo-count" aria-hidden="true">📷 ${galleryImages.length}</span>`
      : "";
    const zone = item.zone || "";
    const circuit = item.circuit ? `<p class="muted">${t("Circuito")} ${item.circuit}</p>` : "";
    const contact = item.contact ? `<p class="muted">${t("Encargado/contacto")}: ${item.contact}</p>` : "";
    const schedule = item.schedule ? `<p class="muted">${t("Horario")}: ${item.schedule}</p>` : "";

    const card = document.createElement("article");
    card.className = "card filial-card";
    card.dataset.zone = zone;
    card.dataset.circuit = item.circuit || "";
    card.innerHTML = `
      <button class="filial-item" type="button">
        <img src="${optimizedLocalImage(image, 720, 480)}" alt="${name}" loading="lazy" decoding="async" width="720" height="480">
        ${photoBadge}
      </button>
      <h3>${name}</h3>
      <p class="muted">${t("Dirección")}: ${address}</p>
      ${circuit}
      ${contact}
      ${schedule}
      <div class="filial-actions">
        <button class="btn btn-primary toggle-map" type="button" aria-expanded="false">${t("Ver ubicación")}</button>
        <a class="btn btn-ghost" target="_blank" rel="noopener" href="${mapsUrl}">${t("Abrir en Google Maps")}</a>
      </div>
      <div class="filial-map" hidden>
        <iframe
          title="Mapa ${name}"
          src="${embedUrl}"
          width="100%" height="300" style="border:0;"
          allowfullscreen loading="lazy"
          referrerpolicy="no-referrer-when-downgrade">
        </iframe>
      </div>
    `;

    card.querySelector(".filial-item").dataset.gallery = JSON.stringify(galleryImages);

    bindMapButton(card);
    return card;
  }

  fetch("/data/filiales.json")
    .then(res => res.ok ? res.json() : Promise.reject(new Error("Sin filiales.json")))
    .then(data => {
      const items = Array.isArray(data) ? data : data.filiales;
      if (!Array.isArray(items) || !items.length) return;

      const publishedItems = items.filter(isPublished);
      grid.replaceChildren(...publishedItems.map(renderFilial));

      window.__refreshFilialSearch?.();
    })
    .catch(() => {});
})();

// ============================================================
// 16. CARGAR GALERIA
// ============================================================
(async function galleryLoader() {
  const track = document.getElementById("galleryTrack");
  const loading = document.getElementById("galleryLoading");
  const counter = document.getElementById("galleryCounter");
  const filters = document.getElementById("galleryFilters");
  const pagination = document.getElementById("galleryPagination");
  const previousPageButton = document.getElementById("galleryPrevPage");
  const nextPageButton = document.getElementById("galleryNextPage");
  const pageStatus = document.getElementById("galleryPageStatus");
  if (!track) return;
  const language = window.iadsderI18n?.language?.() || "es";
  let sections = [];
  let activeSection = "all";
  let currentPage = 0;

  function pageSize() {
    return window.matchMedia("(max-width: 650px)").matches ? 6 : 8;
  }

  function normalizeGalleryItem(item, section) {
    if (typeof item === "string") return [{ image: item, alt: section.title, section: section.title }];
    if (Array.isArray(item)) return item.flatMap(entry => normalizeGalleryItem(entry, section));
    if (!item || typeof item !== "object") return [];
    const sources = Array.isArray(item.image) ? item.image : [item.image];
    return sources.flatMap(source => source ? [{ ...item, image: source, section: section.title }] : []);
  }

  function activeImages() {
    const selected = activeSection === "all"
      ? sections
      : sections.filter(section => section.id === activeSection);
    return selected.flatMap(section => section.images);
  }

  function renderImages() {
    const images = activeImages();
    if (counter) {
      counter.textContent = language === "en"
        ? `${images.length} ${images.length === 1 ? "photo" : "photos"}`
        : `${images.length} ${images.length === 1 ? "fotografía" : "fotografías"}`;
    }

    if (!images.length) {
      if (loading) loading.textContent = language === "en"
        ? "There are no published photos yet."
        : "Todavía no hay fotografías publicadas.";
      return;
    }

    track.replaceChildren();

    const perPage = pageSize();
    const totalPages = Math.max(1, Math.ceil(images.length / perPage));
    currentPage = Math.min(currentPage, totalPages - 1);
    const firstImage = currentPage * perPage;

    images.slice(firstImage, firstImage + perPage).forEach((img) => {
      const btn = document.createElement("button");
      btn.className = "gallery-item";
      btn.type = "button";
      btn.setAttribute("aria-label", `${language === "en" ? "Open photo from" : "Abrir fotografía de"} ${img.section}`);

      const im = document.createElement("img");
      im.src = optimizedLocalImage(img.image, 720, 480);
      im.alt = img.alt || img.section || "Foto";
      im.loading = "lazy";
      im.decoding = "async";
      im.width = 720;
      im.height = 480;

      const label = document.createElement("span");
      label.className = "gallery-item__label";
      label.textContent = img.section;
      btn.append(im, label);
      track.appendChild(btn);
    });

    if (pagination) pagination.hidden = totalPages <= 1;
    if (previousPageButton) previousPageButton.disabled = currentPage === 0;
    if (nextPageButton) nextPageButton.disabled = currentPage >= totalPages - 1;
    if (pageStatus) pageStatus.textContent = language === "en"
      ? `Page ${currentPage + 1} of ${totalPages}`
      : `Página ${currentPage + 1} de ${totalPages}`;
  }

  function renderFilters() {
    if (!filters) return;
    filters.replaceChildren();
    const choices = sections.length > 1
      ? [{ id: "all", title: language === "en" ? "All" : "Todas" }, ...sections]
      : sections;
    choices.forEach(section => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "gallery-filter";
      button.textContent = section.title;
      button.setAttribute("aria-pressed", String(section.id === activeSection || (sections.length === 1 && section.id === sections[0].id)));
      button.addEventListener("click", () => {
        activeSection = section.id;
        currentPage = 0;
        filters.querySelectorAll(".gallery-filter").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
        renderImages();
      });
      filters.append(button);
    });
  }

  try {
    const [response, primaryResponse] = await Promise.all([
      fetch("/data/galeria.json", { cache: "no-cache" }),
      fetch("/data/galeria-principal.json", { cache: "no-cache" })
    ]);
    if (!response.ok || !primaryResponse.ok) throw new Error("Galería no disponible");
    const [data, primaryData] = await Promise.all([response.json(), primaryResponse.json()]);
    const primary = {
      id: "principal",
      title: primaryData.tituloPrincipal || "Eventos juveniles",
      description: primaryData.descripcionPrincipal || "",
      rawImages: Array.isArray(primaryData.imagenes) ? primaryData.imagenes : []
    };
    const extraSections = (Array.isArray(data.secciones) ? data.secciones : [])
      .filter(section => section && section.published !== false && section.titulo)
      .map((section, index) => ({
        id: `seccion-${index}`,
        title: section.titulo,
        description: section.descripcion || "",
        rawImages: Array.isArray(section.imagenes) ? section.imagenes : []
      }));
    sections = [primary, ...extraSections]
      .map(section => ({ ...section, images: section.rawImages.flatMap(item => normalizeGalleryItem(item, section)).filter(isPublished) }))
      .filter(section => section.images.length);
    if (!sections.length) {
      if (loading) loading.textContent = language === "en" ? "There are no published photos yet." : "Todavía no hay fotografías publicadas.";
      return;
    }
    activeSection = sections.length > 1 ? "all" : sections[0].id;
    renderFilters();
    renderImages();
  } catch (e) {
    console.error(e);
    if (loading) loading.textContent = language === "en"
      ? "The photos could not be loaded. Please try again."
      : "No se pudieron cargar las fotografías. Intenta nuevamente.";
    if (counter) counter.textContent = "Galería no disponible";
  }

  previousPageButton?.addEventListener("click", () => {
    if (currentPage <= 0) return;
    currentPage -= 1;
    renderImages();
  });

  nextPageButton?.addEventListener("click", () => {
    const totalPages = Math.ceil(activeImages().length / pageSize());
    if (currentPage >= totalPages - 1) return;
    currentPage += 1;
    renderImages();
  });

  window.addEventListener("resize", () => {
    currentPage = 0;
    renderImages();
  }, { passive: true });
})();

// ============================================================
// 17. CONTROLES DEL CARRUSEL
// ============================================================
(function galleryCarouselControls() {
  const track = document.getElementById("galleryTrack");
  if (!track) return;

  const wrap = track.closest(".gallery-carousel");
  const prev = wrap?.querySelector(".gallery-nav.prev");
  const next = wrap?.querySelector(".gallery-nav.next");

  function getStep() {
    const item = track.querySelector(".gallery-item");
    if (!item) return 300;
    const gap = 14;
    return item.getBoundingClientRect().width + gap;
  }

  function go(dir) {
    track.scrollBy({ left: dir * getStep(), behavior: "smooth" });
  }

  prev?.addEventListener("click", () => go(-1));
  next?.addEventListener("click", () => go(1));
})();

// ============================================================
// 18. LIGHTBOX GALERIA GENERAL + FILIALES
// ============================================================
(function galleryLightbox() {
  const modal = document.getElementById("imgModal");
  const view = document.getElementById("imgModalView");
  const prevBtn = document.getElementById("imgPrev");
  const nextBtn = document.getElementById("imgNext");
  const counterEl = document.getElementById("imgModalCounter");
  const backdrop = modal?.querySelector(".img-modal__backdrop");

  if (!modal || !view || !prevBtn || !nextBtn || !backdrop) return;

  let images = [];
  let currentIndex = 0;
  let galleryScrollY = 0;
  let galleryTrigger = null;

  let touchStartX = 0;
  let touchEndX = 0;
  const minSwipeDistance = 50;

  // ABRIR GALERIA
  function normalizeImage(item, fallbackAlt = "Imagen") {
    return typeof item === "string"
      ? { src: item, alt: fallbackAlt, caption: fallbackAlt, date: "" }
      : item;
  }

  function updateModalImage() {
    const item = images[currentIndex];
    if (!item) return;
    view.src = item.src;
    view.alt = item.alt || item.caption || "Imagen";
    if (counterEl) counterEl.textContent = `${currentIndex + 1} de ${images.length}`;
  }

  function openGallery(galleryImages, startIndex = 0, alt = "Imagen") {
    images = galleryImages.map(item => normalizeImage(item, alt));
    currentIndex = startIndex;

    if (!images.length) return;

    updateModalImage();

    galleryScrollY = window.scrollY;
    galleryTrigger = document.activeElement;
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    document.body.style.position = "fixed";
    document.body.style.top = `-${galleryScrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.overflow = "hidden";

    // Mostrar flechas solo si hay varias imagenes
    prevBtn.style.display = images.length > 1 ? "grid" : "none";
    nextBtn.style.display = images.length > 1 ? "grid" : "none";
  }

  // CERRAR
  function closeGallery() {
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    view.src = "";
    view.alt = "";
    images = [];
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    document.body.style.overflow = "";
    window.scrollTo({ top: galleryScrollY, behavior: "instant" });
    if (galleryTrigger instanceof HTMLElement) galleryTrigger.focus({ preventScroll: true });
    galleryTrigger = null;
  }

  // SIGUIENTE
  function showNext() {
    if (!images.length) return;
    currentIndex = (currentIndex + 1) % images.length;
    updateModalImage();
  }

  // ANTERIOR
  function showPrev() {
    if (!images.length) return;
    currentIndex = (currentIndex - 1 + images.length) % images.length;
    updateModalImage();
  }

  // CLICK GLOBAL
  document.addEventListener("click", (e) => {

    // ===== FILIALES =====
    const filialBtn = e.target.closest(".filial-item");
    if (filialBtn) {
      const img = filialBtn.querySelector("img");
      const gallery = filialBtn.dataset.gallery;

      if (!gallery) return;

      let filialImages;
      try {
        filialImages = JSON.parse(gallery);
      } catch {
        filialImages = gallery.split(",").map(src => src.trim()).filter(Boolean);
      }

      openGallery(filialImages, 0, img?.alt || "Imagen de filial");
      return;
    }

    // ===== GALERIA PRINCIPAL =====
    const galleryBtn = e.target.closest(".gallery-item");
    if (galleryBtn) {
      const galleryImgs = Array.from(document.querySelectorAll(".gallery-item img"));
      const clickedImg = galleryBtn.querySelector("img");

      if (!clickedImg || !galleryImgs.length) return;

      const urls = galleryImgs.map(img => {
        return {
          src: img.src,
          alt: img.alt,
          caption: "Fotografía de evento juvenil",
          date: ""
        };
      });
      const index = galleryImgs.indexOf(clickedImg);

      openGallery(urls, index, clickedImg.alt || "Imagen");
    }
  });

  // BOTONES
  prevBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    showPrev();
  });

  nextBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    showNext();
  });

  // CERRAR
  backdrop.addEventListener("click", closeGallery);

  modal.querySelectorAll("[data-close]").forEach(el => {
    el.addEventListener("click", closeGallery);
  });

  // TECLADO
  document.addEventListener("keydown", (e) => {
    if (modal.hidden) return;

    if (e.key === "Escape") closeGallery();
    if (e.key === "ArrowRight") showNext();
    if (e.key === "ArrowLeft") showPrev();
  });

  // SWIPE (CELULAR)
  view.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  view.addEventListener("touchend", (e) => {
    touchEndX = e.changedTouches[0].screenX;
    const distance = touchEndX - touchStartX;

    if (Math.abs(distance) < minSwipeDistance) return;

    if (distance < 0) {
      showNext();
    } else {
      showPrev();
    }
  }, { passive: true });

})();
