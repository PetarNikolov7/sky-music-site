"use client";

import { useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { createProduct, updateProduct } from "./actions";

type ProductFormCategory = {
  id: string;
  name: string;
  subcategories: {
    id: string;
    name: string;
  }[];
};

type ProductFormBrand = {
  id: string;
  name: string;
};

export type ProductFormInitialValues = {
  id?: string;
  name: string;
  slug: string;
  sku: string;
  brandId: string;
  categoryId: string;
  subcategoryId: string;
  shortDescription: string;
  description: string;
  priceAmount: string;
  currency: string;
  stockStatus: string;
  badges: string[];
  isPublished: boolean;
  isFeatured: boolean;
};

type ProductFormProps = {
  mode?: "create" | "edit";
  categories: ProductFormCategory[];
  brands: ProductFormBrand[];
  initialValues?: ProductFormInitialValues;
};

const stockStatuses = [
  {
    value: "available",
    label: "Наличен",
  },
  {
    value: "on_request",
    label: "По заявка",
  },
  {
    value: "out_of_stock",
    label: "Изчерпан",
  },
];

function slugify(input: string) {
  const basicMap: Record<string, string> = {
    а: "a",
    б: "b",
    в: "v",
    г: "g",
    д: "d",
    е: "e",
    ж: "zh",
    з: "z",
    и: "i",
    й: "y",
    к: "k",
    л: "l",
    м: "m",
    н: "n",
    о: "o",
    п: "p",
    р: "r",
    с: "s",
    т: "t",
    у: "u",
    ф: "f",
    х: "h",
    ц: "ts",
    ч: "ch",
    ш: "sh",
    щ: "sht",
    ъ: "a",
    ь: "",
    ю: "yu",
    я: "ya",
  };

  return input
    .toLowerCase()
    .split("")
    .map((character) => basicMap[character] ?? character)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

function getDefaultValues(
  categories: ProductFormCategory[],
  initialValues?: ProductFormInitialValues,
): ProductFormInitialValues {
  const firstCategory = categories[0];
  const firstSubcategory = firstCategory?.subcategories[0];

  return {
    id: initialValues?.id,
    name: initialValues?.name ?? "",
    slug: initialValues?.slug ?? "",
    sku: initialValues?.sku ?? "",
    brandId: initialValues?.brandId ?? "",
    categoryId: initialValues?.categoryId ?? firstCategory?.id ?? "",
    subcategoryId: initialValues?.subcategoryId ?? firstSubcategory?.id ?? "",
    shortDescription: initialValues?.shortDescription ?? "",
    description: initialValues?.description ?? "",
    priceAmount: initialValues?.priceAmount ?? "",
    currency: initialValues?.currency ?? "EUR",
    stockStatus: initialValues?.stockStatus ?? "available",
    badges: initialValues?.badges ?? [],
    isPublished: initialValues?.isPublished ?? false,
    isFeatured: initialValues?.isFeatured ?? false,
  };
}

function EditorSubmit({edit}:{edit:boolean}) {
  const {pending}=useFormStatus();
  return <button type="submit" className="admin-btn primary" disabled={pending}>{pending?"Запазване…":edit?"Запази промените":"Създай и добави снимки"}</button>;
}

export default function ProductForm({mode="create",categories,brands,initialValues}:ProductFormProps) {
  const defaults=getDefaultValues(categories,initialValues);
  const isEditMode=mode==="edit";
  const [name,setName]=useState(defaults.name);
  const [slug,setSlug]=useState(defaults.slug);
  const [slugTouched,setSlugTouched]=useState(isEditMode);
  const [categoryId,setCategoryId]=useState(defaults.categoryId);
  const [subcategoryId,setSubcategoryId]=useState(defaults.subcategoryId);
  const [brandId,setBrandId]=useState(defaults.brandId);
  const [newBrand,setNewBrand]=useState("");
  const [published,setPublished]=useState(defaults.isPublished);
  const availableSubcategories=useMemo(()=>categories.find(category=>category.id===categoryId)?.subcategories??[],[categories,categoryId]);
  const categoryMissing=!!categoryId&&!categories.some(c=>c.id===categoryId);
  const subcategoryMissing=!!subcategoryId&&!availableSubcategories.some(c=>c.id===subcategoryId);
  const brandMissing=!!brandId&&!brands.some(b=>b.id===brandId);
  const formAction=isEditMode?updateProduct:createProduct;
  function changeName(value:string){setName(value);if(!slugTouched)setSlug(slugify(value));}
  function changeCategory(value:string){
    setCategoryId(value);
    const next=categories.find(c=>c.id===value)?.subcategories??[];
    setSubcategoryId(next[0]?.id??"");
  }

  return <form action={formAction} className="admin-product-editor admin-form-fields">
    {isEditMode&&defaults.id&&<input type="hidden" name="product_id" value={defaults.id}/>}
    {!isEditMode&&<input type="hidden" name="next_step" value="images"/>}
    <div className="admin-editor-columns">
      <div className="admin-editor-main">
        <section className="admin-panel admin-editor-identity">
          <div className="admin-panel-heading"><h2>Основни данни</h2></div>
          <div className="admin-field-grid">
            <label className="admin-field-full">Име на продукта *<input name="name" value={name} onChange={e=>changeName(e.target.value)} placeholder="Напр. Yamaha C40" minLength={2} required/></label>
            <label>Марка *<select name="brand_id" value={brandId} onChange={e=>setBrandId(e.target.value)} required={!newBrand.trim()}>
              <option value="">Избери марка</option>
              {brandMissing&&<option value={brandId}>Текуща марка (неактивна)</option>}
              {brands.map(brand=><option key={brand.id} value={brand.id}>{brand.name}</option>)}
            </select></label>
            <label>Нова марка<input name="new_brand_name" placeholder="Само ако липсва" value={newBrand} onChange={e=>setNewBrand(e.target.value)}/><small>Въведеното име заменя избраната марка.</small></label>
            <label>Категория *<select name="category_id" value={categoryId} onChange={e=>changeCategory(e.target.value)} required>
              <option value="">Избери категория</option>
              {categoryMissing&&<option value={categoryId}>Текуща категория (неактивна)</option>}
              {categories.map(category=><option key={category.id} value={category.id}>{category.name}</option>)}
            </select></label>
            <label>Подкатегория *<select name="subcategory_id" value={subcategoryId} onChange={e=>setSubcategoryId(e.target.value)} required>
              <option value="">Избери подкатегория</option>
              {subcategoryMissing&&<option value={subcategoryId}>Текуща подкатегория (неактивна)</option>}
              {availableSubcategories.map(sub=><option key={sub.id} value={sub.id}>{sub.name}</option>)}
            </select></label>
            {(categoryMissing||subcategoryMissing||brandMissing)&&<p className="admin-field-full admin-warning" role="alert">Текущата категоризация или марка не е сред активните. Избери активна стойност преди запис.</p>}
          </div>
        </section>
        <section className="admin-panel admin-editor-description">
          <div className="admin-panel-heading"><h2>Описание</h2></div>
          <div className="admin-field-grid">
            <label className="admin-field-full">Кратко описание<textarea name="short_description" rows={3} defaultValue={defaults.shortDescription} placeholder="Кратък текст за продуктовата карта."/></label>
            <label className="admin-field-full">Пълно описание<textarea name="description" rows={10} defaultValue={defaults.description} placeholder="Информация за продукта."/></label>
          </div>
        </section>
      </div>
      <div className="admin-editor-side">
        <section className="admin-panel admin-editor-price">
          <div className="admin-panel-heading"><h2>Цена и наличност</h2></div>
          <div className="admin-field-grid admin-price-fields">
            <label>Цена *<input name="price_amount" inputMode="decimal" placeholder="150,00" defaultValue={defaults.priceAmount} required/></label>
            <label>Валута<select name="currency" defaultValue={defaults.currency}><option value="EUR">EUR</option><option value="BGN">BGN</option></select></label>
            <label className="admin-field-full">Наличност<select name="stock_status" defaultValue={defaults.stockStatus}>{stockStatuses.map(status=><option key={status.value} value={status.value}>{status.label}</option>)}</select></label>
          </div>
        </section>
        <section className="admin-panel admin-editor-visibility">
          <div className="admin-panel-heading"><h2>Публикуване</h2><span className={"admin-pill "+(published?"is-live":"is-hidden")}>{published?"Публикуван":"Скрит"}</span></div>
          <div className="admin-editor-checks">
            <label className="admin-editor-check"><input name="is_published" type="checkbox" checked={published} onChange={e=>setPublished(e.target.checked)} disabled={!isEditMode}/><span><strong>Видим в магазина</strong><small>{isEditMode?"Изисква основна снимка, характеристики и задължителните данни.":"Първо създай продукта, добави снимки и характеристики, след това го публикувай."}</small></span></label>
            <label className="admin-editor-check"><input name="is_featured" type="checkbox" defaultChecked={defaults.isFeatured}/><span><strong>Избран продукт</strong><small>Включва продукта сред кандидатите за избрани предложения.</small></span></label>
          </div>
        </section>
        <section className="admin-panel admin-editor-extra">
          <div className="admin-panel-heading"><h2>Допълнителни данни</h2></div>
          <div className="admin-field-grid">
            <label className="admin-field-full">Адрес на продукта (slug) *<input name="slug" value={slug} onChange={e=>{setSlugTouched(true);setSlug(slugify(e.target.value));}} required pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="yamaha-c40"/><small>{isEditMode?"Промяна на адреса може да засегне съществуващи връзки и SEO.":"Генерира се автоматично от името."}</small></label>
            <label className="admin-field-full">SKU / вътрешен код<input name="sku" defaultValue={defaults.sku} placeholder="По желание"/></label>
            <label className="admin-field-full">Етикети<input name="badges" defaultValue={defaults.badges.join(", ")} placeholder="Yamaha, 4/4"/><small>Раздели етикетите със запетая.</small></label>
          </div>
        </section>
      </div>
    </div>
    <div className="admin-editor-save"><span className="admin-muted">* Задължителни полета</span><div className="admin-actions"><Link href="/admin/products" className="admin-btn">Отказ</Link><EditorSubmit edit={isEditMode}/></div></div>
  </form>;
}
