(() => {
  const groups = [...document.querySelectorAll(".group")];
  if (!groups.length) return;
  const roleLinks = [...document.querySelectorAll(".role-nav a")];
  const deviceLinks = [...document.querySelectorAll("[data-device]")];
  const toast = document.querySelector(".toast");
  const viewer = document.querySelector("#viewer");
  const viewerImage = document.querySelector("#viewer-img");
  let current;
  let preferredDevice = "desktop";
  let timer;
  let observer;

  function announce(message) {
    clearTimeout(timer);
    toast.textContent = message;
    timer = setTimeout(() => { toast.textContent = ""; }, 2800);
  }

  function activate(group) {
    if (!group) return;
    if (current !== group) {
      if (current) current.querySelectorAll("video").forEach(video => video.pause());
      current = group;
      groups.forEach(view => { view.hidden = view !== current; });
    }
    const role = current.dataset.roleGroup;
    const device = current.dataset.deviceGroup;
    if (device !== "all") preferredDevice = device;
    document.querySelector(".brand-shortcut")?.setAttribute("aria-current", String(role === "brand"));
    for (const link of roleLinks) {
      const candidates = groups.filter(view => view.dataset.roleGroup === link.dataset.role);
      const target = candidates.find(view => view.dataset.deviceGroup === preferredDevice) || candidates[0];
      link.href = "#" + target.id;
      link.setAttribute("aria-current", String(link.dataset.role === role));
    }
    deviceLinks.forEach(link => link.setAttribute("aria-current", String(link.dataset.device === device)));
    if (observer) observer.disconnect();
    const sectors = [...current.querySelectorAll(".sector")];
    if (sectors.length && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(() => {
        const sectorNav = current.querySelector(".sector-nav");
        const header = document.querySelector(".role-row").offsetHeight + (window.innerWidth <= 800 && sectorNav ? sectorNav.offsetHeight : 0);
        const firstBelow = sectors.findIndex(s => s.getBoundingClientRect().top > header + 36);
        const index = firstBelow === -1 ? sectors.length - 1 : Math.max(0, firstBelow - 1);
        for (const link of current.querySelectorAll(".sector-nav a")) {
          link.setAttribute("aria-current", String(link.hash === "#" + sectors[index].id));
        }
      }, {rootMargin: "-12% 0px -50% 0px"});
      sectors.forEach(section => observer.observe(section));
    }
  }

  function targetForHash(hash) {
    try { return document.getElementById(decodeURIComponent(hash.slice(1))); }
    catch { return null; }
  }

  function navigate(target, scroll = true) {
    const group = target?.closest(".group");
    activate(group || current || groups[0]);
    if (scroll && target) target.scrollIntoView({block: "start", behavior: "instant"});
  }

  async function copyText(value) {
    try {
      if (!navigator.clipboard) throw new Error("no clipboard");
      await navigator.clipboard.writeText(value);
    } catch {
      const temp = document.createElement("textarea");
      temp.value = value;
      temp.setAttribute("readonly", "");
      temp.style.position = "fixed";
      temp.style.insetInlineStart = "-9999px";
      document.body.append(temp);
      const previous = document.activeElement;
      temp.select();
      let copied = false;
      try { copied = document.execCommand("copy"); } catch {}
      temp.remove();
      previous?.focus({preventScroll: true});
      if (!copied) {
        window.prompt("אפשר להעתיק את הטקסט מכאן", value);
        return;
      }
    }
    announce("הועתק ללוח");
  }

  function baseLink() {
    const url = new URL(location.href);
    url.hash = "";
    return url.href;
  }

  function copyItem(card) {
    const title = card.querySelector("h4").textContent;
    const features = [...card.querySelectorAll(".features li")].map(li => li.textContent);
    const marketing = card.querySelector(".marketing")?.textContent;
    const rank = card.querySelector(".rating")?.textContent;
    const src = card.dataset.gptSource || card.querySelector(".download").href;
    const contents = [
      "OnTrack | " + card.dataset.context + " | " + title,
      card.querySelector(".description").textContent,
      features.length ? "תכונות במסך — " + features.join(", ") : "",
      rank, marketing, "קובץ המקור", src,
      "הפריט בקטלוג", baseLink() + "#" + card.id,
    ].filter(Boolean);
    return copyText(contents.join("\n"));
  }

  function openViewer(link) {
    const card = link.closest(".card");
    viewer.querySelector("h2").textContent = card.querySelector("h4").textContent;
    viewerImage.src = link.href;
    viewerImage.alt = link.querySelector("img").alt;
    viewer.querySelector(".viewer-foot p").textContent = card.querySelector(".description").textContent;
    viewer.querySelector(".viewer-foot a").href = link.href;
    viewer.showModal();
    document.documentElement.style.overflow = "hidden";
  }

  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const control = event.target.closest("button,a");
    if (!control) return;
    if (control.matches("[data-share]")) {
      copyText(baseLink());
    } else if (control.matches("[data-copy]")) {
      copyItem(control.closest(".card"));
    } else if (control.matches("[data-enlarge]") && typeof viewer.showModal === "function") {
      event.preventDefault();
      openViewer(control);
    } else if (control.matches('a[href^="#"]')) {
      const target = targetForHash(control.hash);
      if (!target) return;
      event.preventDefault();
      if (location.hash !== control.hash) history.pushState(null, "", control.hash);
      navigate(target);
      target.tabIndex = -1;
      target.focus({preventScroll: true});
    }
  });

  viewer.querySelector("button").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", event => {
    if (event.target === viewer) {
      const bounds = viewer.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
    }
  });
  viewer.addEventListener("close", () => {
    document.documentElement.style.overflow = "";
    viewerImage.removeAttribute("src");
  });
  window.addEventListener("hashchange", () => navigate(targetForHash(location.hash)));
  document.documentElement.classList.add("enhanced");
  const target = targetForHash(location.hash);
  navigate(target, Boolean(target));
})();
