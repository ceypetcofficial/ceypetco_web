import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import api from "../api";
import displayImageUrl from "../utils/displayImageUrl";
import { getVideoDetails } from "../utils/videoEmbed";

const ITEMS_PER_PAGE = 12;

function Viewer({ item, onClose, onPrevious, onNext, count, index }) {
  const closeRef = useRef(null);
  useEffect(() => {
    const prior = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const key = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft" && count > 1) onPrevious();
      if (event.key === "ArrowRight" && count > 1) onNext();
      if (event.key === "Tab") {
        const buttons = [...document.querySelectorAll(".gallery-viewer button")];
        const first = buttons[0], last = buttons.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = overflow; window.removeEventListener("keydown", key); prior?.focus?.(); };
  }, [onClose, onNext, onPrevious, count]);
  const src = getVideoDetails(item.mediaUrl).embedUrl;
  return createPortal(
    <div className="gallery-viewer" role="dialog" aria-modal="true" aria-label={item.title} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="gallery-viewer-glow" aria-hidden="true" />
      <div className="gallery-viewer-panel">
        <div className="gallery-viewer-top">
          <div className="gallery-viewer-brand"><span>CEYPETCO</span><b>Media Gallery</b></div>
          <div className="gallery-viewer-tools"><span className="gallery-viewer-count"><b>{String(index + 1).padStart(2, "0")}</b><i>/</i>{String(count).padStart(2, "0")}</span><button ref={closeRef} type="button" onClick={onClose} aria-label="Close media viewer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button></div>
        </div>
        <div className="gallery-viewer-stage">
          <span className="gallery-viewer-type">{item.type === "video" ? "Video" : "Photography"}</span>
          {count > 1 && <button type="button" className="gallery-viewer-prev" onClick={onPrevious} aria-label="Previous media"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg></button>}
          {item.type === "video" ? (src ? <iframe src={`${src}${src.includes("?") ? "&" : "?"}autoplay=1`} title={item.title} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /> : <p className="gallery-viewer-error">This video link cannot be embedded.</p>) : <img src={displayImageUrl(item.mediaUrl, { width: 1600 })} alt={item.altText || item.title} />}
          {count > 1 && <button type="button" className="gallery-viewer-next" onClick={onNext} aria-label="Next media"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg></button>}
        </div>
        <div className="gallery-viewer-caption"><div className="gallery-viewer-copy"><span>{item.category}</span><h2>{item.title}</h2>{item.description && <p>{item.description}</p>}</div><div className="gallery-viewer-hint" aria-hidden="true"><span><kbd>←</kbd><kbd>→</kbd> Browse</span><span><kbd>ESC</kbd> Close</span></div></div>
      </div>
    </div>, document.body,
  );
}

export default function GalleryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [active, setActive] = useState(null);
  useEffect(() => {
    let live = true;
    api.get("/admin/gallery").then(({ data }) => live && setItems(data.data || [])).catch(() => live && setError("The gallery could not be loaded. Please try again later.")).finally(() => live && setLoading(false));
    return () => { live = false; };
  }, []);
  const categories = useMemo(() => [...items.reduce((unique, item) => {
    const category = item.category?.trim();
    if (category && !unique.has(category.toLocaleLowerCase())) unique.set(category.toLocaleLowerCase(), category);
    return unique;
  }, new Map()).values()].sort((a, b) => a.localeCompare(b)), [items]);
  const visible = useMemo(() => items.filter((item) => filter === "all" || item.type === filter || item.category === filter), [items, filter]);
  const pageCount = Math.max(1, Math.ceil(visible.length / ITEMS_PER_PAGE));
  const pagedItems = visible.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);
  const chooseFilter = (value) => { setFilter(value); setPage(1); setActive(null); };
  const choosePage = (value) => {
    setPage(Math.min(Math.max(1, value), pageCount));
    setActive(null);
    document.getElementById("gallery-heading")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const activeIndex = active ? visible.findIndex((item) => item._id === active._id) : -1;
  const move = (step) => setActive(visible[(activeIndex + step + visible.length) % visible.length]);
  return <main className="inner-page gallery-page">
    <section className="page-hero gallery-hero"><img src="/images/aviation-hero.jpg" alt="" /><div className="container page-hero-copy"><p className="eyebrow light">MEDIA CENTRE · GALLERY</p><h1>Ceypetco in focus</h1><p>Explore photographs and videos from across our people, operations, services and community.</p><div className="breadcrumbs"><a href="/">Home</a><span>/</span><b>Gallery</b></div></div></section>
    <section className="gallery-content content-section" aria-labelledby="gallery-heading"><div className="container">
      <div className="gallery-intro"><p className="eyebrow">VISUAL STORIES</p><h2 id="gallery-heading">Inside Ceypetco</h2><p>A curated view of the people, places and operations behind our work.</p></div>
      <div className="gallery-filters" aria-label="Filter gallery">{[["all", "All media"], ["image", "Photos"], ["video", "Videos"], ...categories.map((c) => [c, c])].map(([value, label]) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => chooseFilter(value)}>{label}</button>)}</div>
      {loading ? <p className="gallery-status" role="status">Loading gallery…</p> : error ? <p className="gallery-status gallery-error" role="alert">{error}</p> : visible.length === 0 ? <p className="gallery-status">No published media matches this filter.</p> : <div className="gallery-grid">{pagedItems.map((item) => { const video = item.type === "video" ? getVideoDetails(item.mediaUrl) : null; const image = item.type === "video" ? item.posterUrl || video.thumbnailUrl : item.mediaUrl; return <button className="gallery-card" type="button" key={item._id} onClick={() => setActive(item)} aria-label={`${item.type === "video" ? "Watch video" : "View photo"}: ${item.title}`}>{image ? <img src={displayImageUrl(image, { width: 768 })} alt={item.altText || item.title} loading="lazy" decoding="async" /> : <span className="gallery-video-placeholder" aria-hidden="true"><i>▶</i><b>{video.provider || "Video"}</b></span>}<span className="gallery-card-shade" /><span className="gallery-card-copy"><small>{item.category}</small><strong>{item.title}</strong><em>{item.type === "video" && <i aria-hidden="true">▶</i>}{item.type === "video" ? `Watch on ${video.provider || "video"}` : "View photo"}</em></span></button>; })}</div>}
      {!loading && !error && pageCount > 1 && <nav className="gallery-pagination" aria-label="Gallery pages"><button type="button" disabled={page === 1} onClick={() => choosePage(page - 1)}>Previous</button><div>{Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => <button type="button" key={number} className={page === number ? "active" : ""} aria-current={page === number ? "page" : undefined} aria-label={`Page ${number}`} onClick={() => choosePage(number)}>{number}</button>)}</div><button type="button" disabled={page === pageCount} onClick={() => choosePage(page + 1)}>Next</button></nav>}
    </div></section>
    {active && <Viewer item={active} index={activeIndex} count={visible.length} onClose={() => setActive(null)} onPrevious={() => move(-1)} onNext={() => move(1)} />}
  </main>;
}
