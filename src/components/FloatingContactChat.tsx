"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { requestHrefForProduct } from "@/lib/order/requestPolicy";

const whatsappNumber = "359884211761";
const messengerUrl = "https://m.me/skymusicbg";
const openChatEventName = "sky-music-open-contact-chat";

type ChatEventDetail = {
  productName?: string;
  productSlug?: string;
};

function makeWhatsappLink(productName: string | null) {
  const message = productName
    ? `Здравейте, имам въпрос относно ${productName}. Моля за повече информация.`
    : "Здравейте, имам въпрос относно продуктите на SKY MUSIC BG.";

  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export default function FloatingContactChat({showLauncher = true}: {showLauncher?: boolean}) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [panelOpen, setPanelOpen] = useState(false);
  const [productName, setProductName] = useState<string | null>(null);
  const [productSlug, setProductSlug] = useState<string | null>(null);

  const whatsappLink = useMemo(
    () => makeWhatsappLink(productName),
    [productName],
  );

  useEffect(() => {
    function handleOpenChat(event: Event) {
      const customEvent = event as CustomEvent<ChatEventDetail>;
      const requestedProduct =
        typeof customEvent.detail?.productName === "string"
          ? customEvent.detail.productName.trim()
          : "";

      setProductName(requestedProduct || null);
      setProductSlug(requestedProduct && typeof customEvent.detail?.productSlug === "string" ? customEvent.detail.productSlug : null);
      setPanelOpen(true);
    }

    window.addEventListener(openChatEventName, handleOpenChat);

    return () => {
      window.removeEventListener(openChatEventName, handleOpenChat);
    };
  }, []);

  useEffect(() => {
    if (!panelOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPanelOpen(false);
        setProductName(null);
        setProductSlug(null);
      }
    }

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;

      if (containerRef.current && !containerRef.current.contains(target)) {
        setPanelOpen(false);
        setProductName(null);
        setProductSlug(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [panelOpen]);

  function togglePanel() {
    if (panelOpen) {
      setPanelOpen(false);
      setProductName(null);
      setProductSlug(null);
      return;
    }

    setProductName(null);
    setProductSlug(null);
    setPanelOpen(true);
  }

  function closePanel() {
    setPanelOpen(false);
    setProductName(null);
    setProductSlug(null);
  }

  return (
    <div
      ref={containerRef}
      className="contact-chat"
    >
      {panelOpen && (
        <section id="contact-chat-panel" aria-label="Чат с нас" className="contact-chat-panel">
          <div className="contact-chat-heading">
            <div className="contact-chat-heading-row">
              <div className="contact-chat-heading-icon">
                <ContactIcon kind="chat" />
              </div>
              <div className="min-w-0 flex-1">
                <h2>Чат с нас</h2>
                <p>SKY MUSIC BG</p>
              </div>
              <button type="button" onClick={closePanel} aria-label="Затворете чата" className="contact-chat-close">
                <ContactIcon kind="close" />
              </button>
            </div>

            {productName ? (
              <div className="contact-chat-product">
                <p>Запитване за продукт</p>
                <strong>{productName}</strong>
              </div>
            ) : (
              <p className="contact-chat-intro">Изберете удобен начин за връзка с нас.</p>
            )}
          </div>

          <div className="contact-chat-options">
            <a href="tel:+359884211761" className="contact-chat-option">
              <span className="contact-chat-option-icon phone"><ContactIcon kind="phone" /></span>
              <span><strong>Обадете се</strong><small>0884 211 761</small></span>
              <ContactIcon kind="chevron" />
            </a>
            <a href={whatsappLink} target="_blank" rel="noreferrer" onClick={closePanel} className="contact-chat-option">
              <span className="contact-chat-option-icon whatsapp"><ContactIcon kind="whatsapp" /></span>
              <span><strong>WhatsApp</strong><small>Изпратете съобщение</small></span>
              <ContactIcon kind="chevron" />
            </a>
            <a href={messengerUrl} target="_blank" rel="noreferrer" onClick={closePanel} className="contact-chat-option">
              <span className="contact-chat-option-icon messenger"><ContactIcon kind="messenger" /></span>
              <span><strong>Messenger</strong><small>Изпратете съобщение</small></span>
              <ContactIcon kind="chevron" />
            </a>
          </div>

          <div className="contact-chat-footer">
            За поръчка използвайте формата <a href={requestHrefForProduct(productName, productSlug)} onClick={closePanel}>„Поръчка / доставка“</a>.
          </div>
        </section>
      )}

      {showLauncher && (
        <button
          type="button"
          onClick={togglePanel}
          aria-label={panelOpen ? "Затворете чата" : "Отворете чата"}
          aria-expanded={panelOpen}
          aria-controls={panelOpen ? "contact-chat-panel" : undefined}
          className="contact-chat-launcher"
        >
          <ContactIcon kind={panelOpen ? "close" : "chat"} />
          <span>{panelOpen ? "Затвори" : "Чат с нас"}</span>
        </button>
      )}
    </div>
  );
}

function ContactIcon({kind}: {kind: "chat" | "phone" | "whatsapp" | "messenger" | "close" | "chevron"}) {
  if (kind === "whatsapp") {
    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.5 11.6a8.6 8.6 0 0 1-12.8 7.5L3 20.5l1.3-4.6a8.6 8.6 0 1 1 16.2-4.3Z"/><path d="M8.2 7.5c-.9.4-1.1 1.8-.2 3.4 1 1.9 2.8 3.6 4.7 4.5 1.7.8 3 .3 3.4-.7l.3-.9-3-1.4-.9 1.1c-1.3-.6-2.4-1.8-3-3l1-1L9.3 7l-1.1.5Z"/></svg>;
  }
  if (kind === "messenger") {
    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 11.4a9 9 0 0 1-9 8.6 10 10 0 0 1-2.8-.4L5 22v-4.5a8.3 8.3 0 0 1-2-5.8 9 9 0 0 1 18 0Z"/><path d="m6.6 14 4.3-4.5 3.2 2.4 3.4-2.4-4.3 4.5-3.1-2.4L6.6 14Z" fill="currentColor" stroke="none"/></svg>;
  }
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === "chat" && <><path d="M20.5 11.5a8.5 8.5 0 0 1-8.5 8.5 9.5 9.5 0 0 1-3.3-.6L4 21l1.4-4.6A8.5 8.5 0 1 1 20.5 11.5Z"/><path d="M8.5 11.5h7M8.5 14.5h4.5"/></>}
    {kind === "phone" && <path d="M7.1 3.8 4.6 4.9c-1.3.6-1.1 2.8-.1 5.2a19.4 19.4 0 0 0 9.4 9.4c2.4 1 4.6 1.1 5.2-.1l1.1-2.5a1 1 0 0 0-.5-1.3l-4.1-1.9a1 1 0 0 0-1.2.3l-1.4 1.7a14 14 0 0 1-4.8-4.8l1.7-1.4a1 1 0 0 0 .3-1.2L8.4 4.3a1 1 0 0 0-1.3-.5Z"/>}
    {kind === "close" && <path d="m6 6 12 12M18 6 6 18"/>}
    {kind === "chevron" && <path d="m9 6 6 6-6 6"/>}
  </svg>;
}
