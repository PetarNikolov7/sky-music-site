import type { Metadata } from "next";
import Link from "next/link";
import LegalPageLayout from "@/components/LegalPageLayout";

const companyName = "Скаймюзик БГ ЕООД";
const companyEmail = "skymusicstorebg@gmail.com";
const phoneDisplay = "+359 884 211 761";
const phoneLink = "tel:+359884211761";

export const metadata: Metadata = {
  alternates: { canonical: "/cookies" },
  title: "Политика за бисквитки",
  description:
    "Информация за бисквитките и сходните технологии, използвани в сайта на SKY MUSIC BG.",
};

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="text-2xl font-bold leading-tight text-[#10203a] md:text-3xl">
      {children}
    </h2>
  );
}

export default function CookiesPage() {
  return (
    <LegalPageLayout
      eyebrow="Правна информация"
      title="Политика за бисквитки"
      updatedAt="30 декември 2026 г."
      intro="Настоящата политика описва използването на бисквитки и сходни технологии в сайта на SKY MUSIC BG, както и начина, по който можете да управлявате своя избор."
    >
      <div className="space-y-10 text-sm leading-7 text-slate-700 md:text-base">
        <section>
          <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5 md:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#174de9]">
              Текущо състояние
            </p>

            <h2 className="mt-4 text-xl font-bold text-[#10203a] md:text-2xl">
              Аналитични и маркетингови бисквитки по Ваш избор
            </h2>

            <p className="mt-4 leading-7 text-slate-700">
              Използваме Google Analytics 4 само ако разрешите аналитичните
              бисквитки. Meta Pixel се използва само при отделно разрешение за маркетингови бисквитки. При отказ съответният инструмент не се зарежда. Google Ads conversion tracking не е активиран.
            </p>

            <p className="mt-4 leading-7 text-slate-700">
              Можете да приемете или откажете без ограничение на достъпа до
              каталога, поръчките и контактите. Променете избора си по всяко
              време чрез „Настройки за бисквитки“ в долната част на сайта.
            </p>
          </div>
        </section>

        <section className="space-y-5">
          <SectionTitle>1. Какво представляват бисквитките</SectionTitle>

          <p>
            Бисквитките са малки текстови файлове или сходни технически
            средства, които могат да бъдат съхранявани на устройството Ви при
            посещение на уебсайт. Те могат да служат за осигуряване на
            основната работа на сайта, запомняне на предпочитания, анализ на
            посещенията или рекламни цели.
          </p>

          <p>
            Не всички бисквитки имат еднаква цел. Част от тях могат да бъдат
            необходими за правилната и сигурна работа на услугата, докато други
            се използват само при допълнителни функции като анализ или
            персонализирана реклама.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-9">
          <SectionTitle>2. Какви категории бисквитки съществуват</SectionTitle>

          <div className="grid gap-4 md:grid-cols-2">
            {[
              {
                title: "Необходими",
                status: "Не изискват предварителен избор",
                text: "Технически средства, необходими за зареждане, сигурност и нормално използване на основните функции на сайта.",
                enabled: true,
              },
              {
                title: "Функционални",
                status: "Не са активирани отделно към момента",
                text: "Средства за запомняне на допълнителни предпочитания или подобрено персонализирано използване на сайта.",
                enabled: false,
              },
              {
                title: "Аналитични",
                status: "Само със съгласие",
                text: "Google Analytics 4 измерва посещаемост, разглеждани страници, успешни заявки, отваряне на формата за поръчка чрез връзка и натискания на бутони за контакт без предаване на данните от формуляра.",
                enabled: false,
              },
              {
                title: "Маркетингови / рекламни",
                status: "Само със съгласие",
                text: "Meta Pixel измерва рекламни кампании във Facebook и Instagram и може да подпомага персонализирането на реклами, като отчита посещения, разгледани публични продукти и успешни заявки на допустими страници.",
                enabled: false,
              },
            ].map((item) => (
              <div
                key={item.title}
                className={
                  item.enabled
                    ? "rounded-2xl border border-blue-200 bg-blue-50 p-5 md:p-6"
                    : "rounded-2xl border border-slate-200 bg-slate-50 p-5 md:p-6"
                }
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h3 className="text-lg font-bold text-[#10203a]">
                    {item.title}
                  </h3>

                  <span
                    className={
                      item.enabled
                        ? "rounded-full bg-blue-100 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-700"
                        : "rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-600"
                    }
                  >
                    {item.enabled ? "Необходими" : (item.title === "Аналитични" || item.title === "Маркетингови / рекламни") ? "По избор" : "Неактивни"}
                  </span>
                </div>

                <p className="mt-4 text-sm font-bold text-slate-700">
                  {item.status}
                </p>

                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-9">
          <SectionTitle>3. Използване на сайта без маркетингови технологии</SectionTitle>

          <p>
            Можете да разглеждате продуктите, категориите, информацията за
            магазина и правните страници без активирани рекламни или
            аналитични технологии от наша страна.
          </p>

          <p>
            Изпращането на заявка чрез страницата „Поръчка / доставка“ служи
            за предаване на въведените от Вас данни към {companyName} с цел
            обработване на заявката. Повече информация за личните данни можете
            да намерите в{" "}
            <Link
              href="/privacy"
              className="font-bold text-[#174de9] transition hover:text-blue-800"
            >
              Политиката за поверителност (GDPR)
            </Link>
            .
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-9">
          <SectionTitle>4. Външни услуги и връзки</SectionTitle>

          <p>
            Сайтът съдържа бутони или връзки към външни услуги, включително
            Google Maps, WhatsApp и Messenger, както и карти за избор на
            куриерски офис.
          </p>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                title: "Google Maps",
                text: "Отваря се само когато натиснете бутона за местоположението на магазина.",
              },
              {
                title: "WhatsApp",
                text: "Отваря се само когато го изберете чрез плаващия бутон „Чат с нас“.",
              },
              {
                title: "Messenger",
                text: "Отваря се само когато го изберете чрез плаващия бутон „Чат с нас“.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
              >
                <h3 className="font-bold text-[#10203a]">{item.title}</h3>

                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {item.text}
                </p>
              </div>
            ))}
          </div>

          <p>
            Картите на Еконт и Спиди се зареждат в страницата за поръчка
            само след натискане на бутона за избор на офис от карта.
            Външната карта може да използва свои бисквитки или сходни
            технологии и да поиска разрешение за местоположение. За повече
            информация вижте политиките на съответния куриер.
          </p>

          <p>
            След като отворите външна услуга, нейният доставчик може да използва
            собствени бисквитки или технологии съгласно собствените си условия
            и политики. Тези външни услуги не се управляват от {companyName}.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-9">
          <SectionTitle>5. Управление на бисквитки чрез браузъра</SectionTitle>

          <p>
            Можете да използвате настройките на браузъра си, за да преглеждате,
            ограничавате или изтривате съхранени бисквитки. Имайте предвид, че
            блокирането на технически необходими средства може да повлияе на
            правилната работа на някои функции на сайтовете, които посещавате.
          </p>

          <p>
            Изборът Ви се запомня в локалното хранилище на браузъра за 180 дни.
            Можете да го промените или оттеглите чрез „Настройки за бисквитки“
            в долната част на всяка публична страница. При оттегляне спираме
            измерването на съответния инструмент и премахваме достъпните му бисквитки от сайта.
          </p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-9">
          <SectionTitle>6. Използвани аналитични и рекламни технологии</SectionTitle>

          <p>Доставчик: Google Ireland Limited. При съгласие Google Analytics може да зададе бисквитки _ga и _ga_NF7S1XK5SL за разграничаване на посещения и сесии. Срокът им е настроен до 180 дни. Локалното хранилище sky-music-analytics-consent-v1 запомня избора за 180 дни. Не изпращаме съдържание на формуляри и премахваме параметрите и фрагментите от URL адресите. </p>
          <p>Повече информация: <a className="font-bold text-[#174de9] underline" href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noreferrer">Как Google обработва данни от сайтове, които използват услугите му</a>.</p>

          <p>Meta Pixel (Meta Platforms Ireland Limited) се зарежда само при изрично разрешение за маркетингови технологии. Meta може да получава IP адрес, браузър, адрес на посетената страница, източник на посещението, идентификатори на бисквитки и събития за измерване на ефективността и персонализиране на рекламите. Бисквитките _fbp и _fbc (ако са приложими) обичайно се използват до около 90 дни; действителният срок зависи от Meta и браузъра. Изборът се запомня отделно като sky-music-marketing-consent-v1 за 180 дни. Не изпращаме полета от формуляри или номера на заявки чрез нашите събития. Не използваме Conversions API или разширено съпоставяне.</p>
          <p>Повече информация: <a className="font-bold text-[#174de9] underline" href="https://www.facebook.com/privacy/policy/" target="_blank" rel="noreferrer">Политика за поверителност на Meta</a> и <a className="font-bold text-[#174de9] underline" href="https://www.facebook.com/privacy/policies/cookies/" target="_blank" rel="noreferrer">Политика за бисквитки на Meta</a>.</p>
        </section>

        <section className="space-y-5 border-t border-slate-200 pt-9">
          <SectionTitle>7. Промени в тази политика</SectionTitle>

          <p>
            Можем да актуализираме тази политика при промяна във
            функционалността на сайта, въвеждане на нови услуги или промяна на
            приложимите изисквания.
          </p>

          <p>
            Актуалната версия ще бъде публикувана на тази страница с посочена
            дата на последна актуализация.
          </p>
        </section>

        <section className="border-t border-slate-200 pt-9">
          <div className="rounded-[1.5rem] border border-blue-200 bg-blue-50 p-6">
            <SectionTitle>Контакт</SectionTitle>

            <p className="mt-5">
              За въпроси относно използването на бисквитки или защитата на
              личните данни можете да се свържете с {companyName}:
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a
                href={phoneLink}
                className="store-btn-primary px-6 py-3"
              >
                {phoneDisplay}
              </a>

              <a
                href={`mailto:${companyEmail}`}
                className="store-btn-secondary px-6 py-3"
              >
                {companyEmail}
              </a>
            </div>
          </div>
        </section>
      </div>
    </LegalPageLayout>
  );
}