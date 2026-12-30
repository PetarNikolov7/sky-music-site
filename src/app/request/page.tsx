"use client";

import {
  Suspense,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { trackLead } from "@/lib/analytics";

const phone = "+359884211761";
const email = "skymusicstorebg@gmail.com";

type DeliveryMethod =
  | "Доставка до офис на куриер"
  | "Доставка до адрес"
  | "Вземане от магазина"
  | "Ще уточним допълнително";

type CourierProvider = "" | "Еконт" | "Спиди";

type SubmitStatus = "idle" | "sending" | "success" | "error";

type EcontOfficeMessage = {
  id?: unknown;
  code?: unknown;
  officeCode?: unknown;
  name?: unknown;
  officeName?: unknown;
  address?: unknown;
  fullAddress?: unknown;
};

type SpeedyOfficeMessage = {
  id?: unknown;
  officeId?: unknown;
  officeCode?: unknown;
  code?: unknown;
  name?: unknown;
  officeName?: unknown;
  address?: unknown;
  fullAddress?: unknown;
  localAddressString?: unknown;
  siteName?: unknown;
  site?: unknown;
};

function objectToReadableString(value: unknown) {
  if (!value || typeof value !== "object") {
    return "";
  }

  const record = value as Record<string, unknown>;
  const priorityKeys = [
    "fullAddress",
    "addressLine",
    "address",
    "text",
    "label",
    "name",
    "city",
    "quarter",
    "street",
    "streetName",
    "num",
    "number",
  ];

  for (const key of priorityKeys) {
    const nestedValue = record[key];

    if (typeof nestedValue === "string" && nestedValue.trim()) {
      return nestedValue.trim();
    }

    if (typeof nestedValue === "number") {
      return String(nestedValue);
    }
  }

  return Object.values(record)
    .filter((nestedValue) => {
      return (
        (typeof nestedValue === "string" && nestedValue.trim()) ||
        typeof nestedValue === "number"
      );
    })
    .slice(0, 6)
    .map((nestedValue) => String(nestedValue).trim())
    .filter(Boolean)
    .join(", ");
}

function safeString(value: unknown) {
  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number") {
    return String(value);
  }

  if (value && typeof value === "object") {
    return objectToReadableString(value);
  }

  return "";
}

function getEcontOfficePayload(value: unknown): EcontOfficeMessage | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const root = value as Record<string, unknown>;
  const possibleOffice =
    root.office ??
    root.selectedOffice ??
    root.econtOffice ??
    root.officeData ??
    root.data ??
    root;

  if (!possibleOffice || typeof possibleOffice !== "object") {
    return null;
  }

  return possibleOffice as EcontOfficeMessage;
}

function normalizeEcontOffice(value: unknown) {
  const office = getEcontOfficePayload(value);

  if (!office) {
    return null;
  }

  const officeId =
    safeString(office.code) ||
    safeString(office.officeCode) ||
    safeString(office.id);
  const officeName =
    safeString(office.name) || safeString(office.officeName);
  const officeAddress =
    safeString(office.address) || safeString(office.fullAddress);

  if (!officeId && !officeName && !officeAddress) {
    return null;
  }

  return {
    officeId,
    officeName,
    officeAddress,
  };
}

function parseMessagePayload(value: unknown) {
  if (typeof value !== "string") {
    return value;
  }

  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

function getSpeedyOfficePayload(value: unknown): SpeedyOfficeMessage | null {
  const parsedValue = parseMessagePayload(value);

  if (!parsedValue || typeof parsedValue !== "object") {
    return null;
  }

  const root = parsedValue as Record<string, unknown>;
  const possibleOffice =
    root.returnedOfficeJsonObject ??
    root.office ??
    root.selectedOffice ??
    root.speedyOffice ??
    root.officeData ??
    root.data ??
    root;

  if (!possibleOffice || typeof possibleOffice !== "object") {
    return null;
  }

  return possibleOffice as SpeedyOfficeMessage;
}

function normalizeSpeedyOffice(value: unknown) {
  const office = getSpeedyOfficePayload(value);

  if (!office) {
    return null;
  }

  const officeId =
    safeString(office.officeId) ||
    safeString(office.officeCode) ||
    safeString(office.code) ||
    safeString(office.id);
  const officeName =
    safeString(office.name) || safeString(office.officeName);
  const officeAddress =
    safeString(office.fullAddress) ||
    safeString(office.address) ||
    safeString(office.localAddressString);

  if (!officeId && !officeName && !officeAddress) {
    return null;
  }

  return {
    officeId,
    officeName,
    officeAddress,
  };
}

const deliveryMethods: DeliveryMethod[] = [
  "Доставка до офис на куриер",
  "Доставка до адрес",
  "Вземане от магазина",
  "Ще уточним допълнително",
];

const courierProviders: CourierProvider[] = ["", "Еконт", "Спиди"];
const econtOfficeLocatorUrl = "https://officelocator.econt.com";
const speedyOfficeLocatorUrl =
  "https://services.speedy.bg/office_locator_widget_v3/office_locator.php";

function RequestPageContent() {
  const searchParams = useSearchParams();
  const productFromUrl = searchParams.get("product") ?? "";
  const productSlugFromUrl = searchParams.get("productSlug") ?? "";

  const [product, setProduct] = useState(productFromUrl);
  const [name, setName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>(
    "Доставка до офис на куриер",
  );
  const [courierProvider, setCourierProvider] = useState<CourierProvider>("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [courierOfficeId, setCourierOfficeId] = useState("");
  const [courierOfficeName, setCourierOfficeName] = useState("");
  const [courierOfficeAddress, setCourierOfficeAddress] = useState("");
  const econtFrame = useRef<HTMLIFrameElement>(null);
  const speedyFrame = useRef<HTMLIFrameElement>(null);
  const [isEcontLocatorOpen, setIsEcontLocatorOpen] = useState(false);
  const [econtLocatorRefreshKey, setEcontLocatorRefreshKey] = useState(0);
  const [isSpeedyLocatorOpen, setIsSpeedyLocatorOpen] = useState(false);
  const [speedyLocatorRefreshKey, setSpeedyLocatorRefreshKey] = useState(0);
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState("");

  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>("idle");
  const [submitError, setSubmitError] = useState("");
  const [orderNumber, setOrderNumber] = useState<number | null>(null);

  const isSending = submitStatus === "sending";
  const isSuccess = submitStatus === "success";

  useEffect(() => {
    if (!isEcontLocatorOpen) {
      return;
    }

    function handleEcontOfficeMessage(event: MessageEvent) {
      if (event.origin !== new URL(econtOfficeLocatorUrl).origin ||
          event.source !== econtFrame.current?.contentWindow) return;
      const normalizedOffice = normalizeEcontOffice(event.data);

      if (!normalizedOffice?.officeId) {
        return;
      }

      setCourierProvider("Еконт");
      setCourierOfficeId(normalizedOffice.officeId);
      setCourierOfficeName(normalizedOffice.officeName);
      setCourierOfficeAddress(normalizedOffice.officeAddress);
      setIsEcontLocatorOpen(false);
    }

    window.addEventListener("message", handleEcontOfficeMessage);

    return () => {
      window.removeEventListener("message", handleEcontOfficeMessage);
    };
  }, [isEcontLocatorOpen]);

  useEffect(() => {
    if (!isSpeedyLocatorOpen) {
      return;
    }

    function handleSpeedyOfficeMessage(event: MessageEvent) {
      const frameWindow = speedyFrame.current?.contentWindow;
      const sender = event.source as WindowProxy | null;
      // The Speedy widget uses a nested same-origin map frame.
      if (event.origin !== new URL(speedyOfficeLocatorUrl).origin ||
          !frameWindow || !sender ||
          (sender !== frameWindow && sender.parent !== frameWindow)) return;
      const normalizedOffice = normalizeSpeedyOffice(event.data);

      if (!normalizedOffice?.officeId) {
        return;
      }

      setCourierProvider("Спиди");
      setCourierOfficeId(normalizedOffice.officeId);
      setCourierOfficeName(normalizedOffice.officeName);
      setCourierOfficeAddress(normalizedOffice.officeAddress);
      setIsSpeedyLocatorOpen(false);
    }

    window.addEventListener("message", handleSpeedyOfficeMessage);

    return () => {
      window.removeEventListener("message", handleSpeedyOfficeMessage);
    };
  }, [isSpeedyLocatorOpen]);


  function getEcontLocatorSrc() {
    const shopUrl =
      typeof window === "undefined"
        ? "https://sky-music-site-sigma.vercel.app"
        : window.location.origin;

    const params = new URLSearchParams({
      shopUrl,
      city: city.trim() || "Бургас",
      officeType: "office",
      lang: "bg",
    });

    return `${econtOfficeLocatorUrl}?${params.toString()}`;
  }

  function getSpeedyLocatorSrc() {
    const params = new URLSearchParams({
      lang: "bg",
      showOfficesList: "1",
      selectOfficeButtonCaption: "Изберете този офис",
      city: city.trim() || "Бургас",
    });

    return `${speedyOfficeLocatorUrl}?${params.toString()}`;
  }

  // A chosen office belongs only to its current delivery method, courier and city.
  // The provider's live locator is the source of truth, never the seed table.
  function clearOfficeSelection() {
    setCourierOfficeId("");
    setCourierOfficeName("");
    setCourierOfficeAddress("");
    setIsEcontLocatorOpen(false);
    setIsSpeedyLocatorOpen(false);
  }

  function refreshEcontLocator() {
    setEcontLocatorRefreshKey((currentKey) => currentKey + 1);
  }

  function refreshSpeedyLocator() {
    setSpeedyLocatorRefreshKey((currentKey) => currentKey + 1);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSubmitError("");

    if (
      deliveryMethod === "Доставка до офис на куриер" &&
      (!courierProvider || !city.trim() || !courierOfficeId)
    ) {
      setSubmitStatus("error");
      setSubmitError(
        "Моля, изберете куриер, град и офис от списъка за доставката.",
      );
      return;
    }

    if (
      deliveryMethod === "Доставка до адрес" &&
      (!courierProvider || !city.trim() || !address.trim())
    ) {
      setSubmitStatus("error");
      setSubmitError(
        "Моля, изберете куриер и попълнете град и адрес за доставката.",
      );
      return;
    }

    setSubmitStatus("sending");

    try {
      const response = await fetch("/api/order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          product,
          productSlug: productSlugFromUrl,
          name,
          phone: customerPhone,
          email: customerEmail,
          deliveryMethod,
          courierProvider,
          city,
          address,
          courierOfficeId,
          courierOfficeName,
          courierOfficeAddress,
          note,
          website,
        }),
      });

      const result = (await response.json().catch(() => null)) as
        | { success?: boolean; error?: string; orderNumber?: number | string }
        | null;

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.error ??
            "Заявката не можа да бъде изпратена. Моля, опитайте отново.",
        );
      }

      const receivedOrderNumber = Number(result.orderNumber);

      setOrderNumber(
        Number.isFinite(receivedOrderNumber) ? receivedOrderNumber : null,
      );
      setSubmitStatus("success");
      trackLead(result.orderNumber);
    } catch (error) {
      setSubmitStatus("error");

      setSubmitError(
        error instanceof Error
          ? error.message
          : "Възникна грешка при изпращане на заявката.",
      );
    }
  }

  function startNewOrder() {
    setName("");
    setCustomerPhone("");
    setCustomerEmail("");
    setDeliveryMethod("Доставка до офис на куриер");
    setCourierProvider("");
    setCity("");
    setAddress("");
    setCourierOfficeId("");
    setCourierOfficeName("");
    setCourierOfficeAddress("");
    setNote("");
    setWebsite("");
    setOrderNumber(null);
    setSubmitStatus("idle");
    setSubmitError("");
  }

  return (
    <main className="storefront request-view">
      <SiteHeader activePage="request" />
      <section className="store-shell request-shell">

        <section className="request-layout">
          <div className="request-aside">
            <div className="request-intro">
              <p className="request-eyebrow">
                SKY MUSIC BG
              </p>

              <h1 className="request-title">
                Поръчка и доставка
              </h1>

              <p className="mt-4 text-base leading-7 text-slate-700">
                Попълнете данните за желания продукт и начин на получаване.
                След изпращане ще получим заявката Ви директно и ще се
                свържем с Вас за потвърждение и уточняване на доставката или
                вземането от магазина.
              </p>

              <div className="request-contact-cards mt-6 grid gap-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.25em] text-slate-600">
                    Телефон
                  </p>

                  <a
                    href={`tel:${phone}`}
                    className="mt-2 block cursor-pointer text-2xl font-bold text-[#10203a] transition hover:text-blue-800"
                  >
                    {phone}
                  </a>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.25em] text-slate-600">
                    Имейл
                  </p>

                  <a
                    href={`mailto:${email}`}
                    className="mt-2 block cursor-pointer break-all text-lg font-bold text-[#10203a] transition hover:text-blue-800"
                  >
                    {email}
                  </a>
                </div>

                <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                  <p className="text-sm leading-7 text-slate-700">
                    За въпроси преди поръчка можете да се свържете с нас по
                    телефон или имейл. Заявката се изпраща директно през тази
                    страница, без да напускате сайта.
                  </p>
                </div>
              </div>
            </div>

            <Link
              href="/products"
              className="request-back mt-4 store-btn-secondary"
            >
              ← Назад към категориите
            </Link>
          </div>

          <div className="request-main">
            <div className="request-form-panel">
              {isSuccess ? (
                <div className="py-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-3xl text-emerald-700 ring-1 ring-emerald-200">
                    ✓
                  </div>

                  <p className="mt-8 request-eyebrow">
                    Заявката е получена
                  </p>

                  <h2 className="mt-2 text-3xl font-bold leading-tight">
                    Благодарим Ви, че избрахте SKY MUSIC BG!
                  </h2>

                  <p className="mt-5 text-lg leading-8 text-slate-700">
                    Заявката Ви за поръчка е получена успешно. Ще се свържем с
                    Вас за потвърждение и уточняване на доставката.
                  </p>

                  {orderNumber && (
                    <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                      <p className="text-xs font-bold uppercase tracking-[0.25em] text-slate-600">
                        Номер на заявка
                      </p>

                      <p className="mt-3 text-3xl font-bold text-[#10203a]">
                        #{orderNumber}
                      </p>
                    </div>
                  )}

                  {product && (
                    <div className="mt-5 rounded-2xl border border-blue-200 bg-blue-50 p-5">
                      <p className="text-xs font-bold uppercase tracking-[0.25em] text-slate-600">
                        Заявен продукт
                      </p>

                      <p className="mt-3 text-lg font-bold text-[#10203a]">
                        {product}
                      </p>
                    </div>
                  )}

                  <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                    <Link
                      href="/products"
                      className="store-btn-primary px-7 py-4"
                    >
                      Разгледайте продуктите
                    </Link>

                    <button
                      type="button"
                      onClick={startNewOrder}
                      className="store-btn-secondary px-7 py-4"
                    >
                      Нова заявка
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="request-eyebrow">
                    Форма за заявка
                  </p>

                  <h2 className="mt-2 text-3xl font-bold">
                    Данни за заявка
                  </h2>

                  <p className="mt-4 text-sm leading-7 text-slate-600">
                    Попълнете необходимите данни за връзка и доставка.
                    Заявката ще бъде изпратена директно до SKY MUSIC BG.
                  </p>

                  <form onSubmit={handleSubmit} className="mt-8 grid gap-5">
                    <div className="hidden" aria-hidden="true">
                      <label htmlFor="website">Website</label>

                      <input
                        id="website"
                        name="website"
                        value={website}
                        onChange={(event) => setWebsite(event.target.value)}
                        tabIndex={-1}
                        autoComplete="off"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="product"
                        className="mb-2 block text-sm font-bold text-slate-700"
                      >
                        Продукт
                      </label>

                      <input
                        id="product"
                        value={product}
                        onChange={(event) => setProduct(event.target.value)}
                        placeholder="Име на продукт"
                        className="request-field"
                        required
                        disabled={isSending}
                      />
                    </div>

                    <div className="grid gap-5 md:grid-cols-2">
                      <div>
                        <label
                          htmlFor="name"
                          className="mb-2 block text-sm font-bold text-slate-700"
                        >
                          Име и фамилия
                        </label>

                        <input
                          id="name"
                          value={name}
                          onChange={(event) => setName(event.target.value)}
                          placeholder="Вашето име"
                          autoComplete="name"
                          className="request-field"
                          required
                          disabled={isSending}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="customer-phone"
                          className="mb-2 block text-sm font-bold text-slate-700"
                        >
                          Телефон
                        </label>

                        <input
                          id="customer-phone"
                          type="tel"
                          value={customerPhone}
                          onChange={(event) =>
                            setCustomerPhone(event.target.value)
                          }
                          placeholder="Телефон за връзка"
                          autoComplete="tel"
                          className="request-field"
                          required
                          disabled={isSending}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="customer-email"
                        className="mb-2 block text-sm font-bold text-slate-700"
                      >
                        Имейл
                      </label>

                      <input
                        id="customer-email"
                        type="email"
                        value={customerEmail}
                        onChange={(event) =>
                          setCustomerEmail(event.target.value)
                        }
                        placeholder="Имейл за връзка"
                        autoComplete="email"
                        className="request-field"
                        disabled={isSending}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="delivery-method"
                        className="mb-2 block text-sm font-bold text-slate-700"
                      >
                        Начин на получаване
                      </label>

                      <select
                        id="delivery-method"
                        value={deliveryMethod}
                        onChange={(event) => {
                          clearOfficeSelection();
                          setDeliveryMethod(event.target.value as DeliveryMethod);
                        }}
                        className="request-field cursor-pointer"
                        disabled={isSending}
                      >
                        {deliveryMethods.map((method) => (
                          <option key={method} value={method}>
                            {method}
                          </option>
                        ))}
                      </select>
                    </div>

                    {(deliveryMethod === "Доставка до офис на куриер" ||
                      deliveryMethod === "Доставка до адрес") && (
                      <div>
                        <label
                          htmlFor="courier-provider"
                          className="mb-2 block text-sm font-bold text-slate-700"
                        >
                          Куриер <span className="ml-1 text-[#174de9]">*</span>
                        </label>

                        <select
                          id="courier-provider"
                          value={courierProvider}
                          onChange={(event) => {
                            clearOfficeSelection();
                            setCourierProvider(event.target.value as CourierProvider);
                          }}
                          className="request-field cursor-pointer"
                          required={
                            deliveryMethod === "Доставка до офис на куриер" ||
                            deliveryMethod === "Доставка до адрес"
                          }
                          disabled={isSending}
                        >
                          {courierProviders.map((provider) => (
                            <option key={provider || "empty"} value={provider}>
                              {provider || "Изберете куриер"}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {deliveryMethod === "Доставка до офис на куриер" && (
                      <div className="grid gap-5 md:grid-cols-2">
                        <div>
                          <label
                            htmlFor="city"
                            className="mb-2 block text-sm font-bold text-slate-700"
                          >
                            Град <span className="ml-1 text-[#174de9]">*</span>
                          </label>

                          <input
                            id="city"
                            value={city}
                            onChange={(event) => { clearOfficeSelection(); setCity(event.target.value); }}
                            placeholder="Град"
                            autoComplete="address-level2"
                            className="request-field"
                            required
                            disabled={isSending}
                          />
                        </div>

                        {courierProvider === "Еконт" ? (
                          <div className="md:col-span-2 rounded-2xl border border-blue-200 bg-blue-50 p-5">
                            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                              <div>
                                <p className="text-sm font-bold text-blue-900">
                                  Избор на офис от картата на Еконт
                                </p>

                                <p className="mt-2 text-sm leading-6 text-slate-700">
                                  Отворете официалната карта, изберете офис и
                                  той ще се попълни автоматично в заявката.
                                  Картата е външна услуга на куриера и може
                                  да поиска достъп до местоположението Ви.
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => setIsEcontLocatorOpen(true)}
                                disabled={isSending}
                                className="store-btn-primary disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                Изберете офис от карта
                              </button>
                            </div>

                            {courierOfficeName ? (
                              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-blue-900">
                                <p className="font-bold">
                                  {courierOfficeName}
                                </p>

                                {courierOfficeAddress && (
                                  <p className="mt-1 text-slate-700">
                                    {courierOfficeAddress}
                                  </p>
                                )}

                                {courierOfficeId && (
                                  <p className="mt-1 text-xs text-slate-600">
                                    Код офис: {courierOfficeId}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <p className="mt-4 text-sm font-bold text-amber-900">
                                Все още не е избран офис на Еконт.
                              </p>
                            )}
                          </div>
                        ) : courierProvider === "Спиди" ? (
                          <div className="md:col-span-2 rounded-2xl border border-blue-200 bg-blue-50 p-5">
                            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                              <div>
                                <p className="text-sm font-bold text-blue-900">
                                  Избор на офис от картата на Спиди
                                </p>

                                <p className="mt-2 text-sm leading-6 text-slate-700">
                                  Отворете официалната карта на Спиди, изберете
                                  офис и той ще се попълни автоматично в заявката.
                                  Картата е външна услуга на куриера и може
                                  да поиска достъп до местоположението Ви.
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => setIsSpeedyLocatorOpen(true)}
                                disabled={isSending}
                                className="store-btn-primary disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                Изберете офис от карта
                              </button>
                            </div>

                            {courierOfficeName ? (
                              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-blue-900">
                                <p className="font-bold">
                                  {courierOfficeName}
                                </p>

                                {courierOfficeAddress && (
                                  <p className="mt-1 text-slate-700">
                                    {courierOfficeAddress}
                                  </p>
                                )}

                                {courierOfficeId && (
                                  <p className="mt-1 text-xs text-slate-600">
                                    Код офис: {courierOfficeId}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <p className="mt-4 text-sm font-bold text-amber-900">
                                Все още не е избран офис на Спиди.
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="md:col-span-2 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm font-bold leading-7 text-amber-900">
                            Моля, изберете Еконт или Спиди.
                          </div>
                        )}
                      </div>
                    )}

                    {deliveryMethod === "Доставка до адрес" && (
                      <div className="grid gap-5 md:grid-cols-2">
                        <div>
                          <label
                            htmlFor="city"
                            className="mb-2 block text-sm font-bold text-slate-700"
                          >
                            Град <span className="ml-1 text-[#174de9]">*</span>
                          </label>

                          <input
                            id="city"
                            value={city}
                            onChange={(event) => { clearOfficeSelection(); setCity(event.target.value); }}
                            placeholder="Град"
                            autoComplete="address-level2"
                            className="request-field"
                            required
                            disabled={isSending}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="address"
                            className="mb-2 block text-sm font-bold text-slate-700"
                          >
                            Адрес <span className="ml-1 text-[#174de9]">*</span>
                          </label>

                          <input
                            id="address"
                            value={address}
                            onChange={(event) => setAddress(event.target.value)}
                            placeholder="Адрес за доставка"
                            autoComplete="street-address"
                            className="request-field"
                            required
                            disabled={isSending}
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="note"
                        className="mb-2 block text-sm font-bold text-slate-700"
                      >
                        Бележка към заявката
                      </label>

                      <textarea
                        id="note"
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        placeholder="Допълнителна информация, въпрос или предпочитан начин за връзка"
                        rows={5}
                        className="request-field resize-y"
                        disabled={isSending}
                      />
                    </div>

                    {submitStatus === "error" && (
                      <div
                        role="alert"
                        className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800"
                      >
                        {submitError}
                      </div>
                    )}

                    <p className="px-2 text-xs leading-6 text-slate-600">
                      Скаймюзик БГ ЕООД използва въведените данни за
                      обработване на заявката, връзка с Вас и изпълнение на
                      потвърдената поръчка. Повече за съхранението и правата
                      Ви:{" "}
                      <a
                        href="/privacy"
                        className="font-bold text-[#174de9] transition hover:text-blue-800"
                      >
                        Политика за поверителност (GDPR)
                      </a>.
                    </p>

                    <button
                      type="submit"
                      disabled={isSending}
                      className="store-btn-primary request-submit disabled:cursor-wait disabled:opacity-70"
                    >
                      {isSending
                        ? "Изпращане на заявката..."
                        : "Изпратете заявката"}
                    </button>

                    <p className="px-2 text-xs leading-6 text-slate-600">
                      С изпращането на заявката потвърждавате, че сте
                      запознати с{" "}
                      <a
                        href="/terms"
                        className="font-bold text-[#174de9] transition hover:text-blue-800"
                      >
                        Общите условия
                      </a>{" "}
                      и условията за{" "}
                      <a
                        href="/delivery-payment"
                        className="font-bold text-[#174de9] transition hover:text-blue-800"
                      >
                        доставка и плащане
                      </a>
                      .
                    </p>
                  </form>
                </>
              )}
            </div>

            <div className="request-steps">
              <h3 className="text-2xl font-bold">Как работи?</h3>

              <div className="mt-5 grid gap-4 md:grid-cols-3">
                {[
                  {
                    step: "01",
                    title: "Попълвате формата",
                    description:
                      "Въвеждате продукт, телефон и данни за доставка или вземане от магазина.",
                  },
                  {
                    step: "02",
                    title: "Получаваме заявката",
                    description:
                      "Заявката се изпраща директно до SKY MUSIC BG, без да напускате сайта.",
                  },
                  {
                    step: "03",
                    title: "Свързваме се с Вас",
                    description:
                      "Свързваме се с Вас за потвърждение и уточняваме доставката или вземането от магазина.",
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
                  >
                    <p className="text-sm font-bold text-[#174de9]">
                      {item.step}
                    </p>

                    <h4 className="mt-3 font-bold">{item.title}</h4>

                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </section>

        {isEcontLocatorOpen && (
          <div className="request-locator fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden bg-white text-[#10203a]">
            <div className="shrink-0 border-b border-slate-200 bg-white p-4">
              <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#174de9]">
                    Еконт
                  </p>
                  <h3 className="mt-2 text-2xl font-bold md:text-3xl">
                    Изберете офис за доставка
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3 md:flex md:items-center">
                  <button
                    type="button"
                    onClick={refreshEcontLocator}
                    className="store-btn-primary"
                  >
                    Покажи списъка отново
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsEcontLocatorOpen(false)}
                    className="store-btn-secondary"
                  >
                    Затвори
                  </button>
                </div>
              </div>
            </div>

            <div className="shrink-0 border-b border-slate-200 bg-blue-50 px-4 py-3 text-xs leading-5 text-blue-900">
              <div className="mx-auto max-w-6xl">
                Ако списъкът с офисите се скрие при плъзгане надолу на телефон,
                натиснете „Покажи списъка отново“.
              </div>
            </div>

            <div className="relative min-h-0 flex-1 bg-white">
              <iframe
                ref={econtFrame}
                key={econtLocatorRefreshKey}
                src={getEcontLocatorSrc()}
                title="Избор на офис на Еконт"
                className="absolute inset-0 h-full w-full border-0 bg-white"
                allow="geolocation"
              />
            </div>
          </div>
        )}

        {isSpeedyLocatorOpen && (
          <div className="request-locator fixed inset-0 z-[9999] flex h-[100dvh] w-screen flex-col overflow-hidden bg-white text-[#10203a]">
            <div className="shrink-0 border-b border-slate-200 bg-white p-4">
              <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#174de9]">
                    Спиди
                  </p>
                  <h3 className="mt-2 text-2xl font-bold md:text-3xl">
                    Изберете офис за доставка
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-3 md:flex md:items-center">
                  <button
                    type="button"
                    onClick={refreshSpeedyLocator}
                    className="store-btn-primary"
                  >
                    Покажи списъка отново
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsSpeedyLocatorOpen(false)}
                    className="store-btn-secondary"
                  >
                    Затвори
                  </button>
                </div>
              </div>
            </div>

            <div className="shrink-0 border-b border-slate-200 bg-blue-50 px-4 py-3 text-xs leading-5 text-blue-900">
              <div className="mx-auto max-w-6xl">
                Ако списъкът с офисите се скрие при плъзгане надолу на телефон,
                натиснете „Покажи списъка отново“.
              </div>
            </div>

            <div className="relative min-h-0 flex-1 bg-white">
              <iframe
                ref={speedyFrame}
                key={speedyLocatorRefreshKey}
                src={getSpeedyLocatorSrc()}
                title="Избор на офис на Спиди"
                className="absolute inset-0 h-full w-full border-0 bg-white"
                allow="geolocation"
              />
            </div>
          </div>
        )}

    </main>
  );
}

export default function RequestPage() {
  return (
    <Suspense
      fallback={
        <main className="storefront request-view">
          <section className="mx-auto max-w-7xl px-5 py-10">
            Зареждане...
          </section>
    
    </main>
      }
    >
      <RequestPageContent />
    </Suspense>
  );
}
