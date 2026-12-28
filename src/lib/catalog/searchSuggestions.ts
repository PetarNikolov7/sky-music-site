import { createCatalogMatcher, indexCatalogProduct, normalizeCatalogSearch } from "./catalogSearch";

export type SearchProduct = {
  id: string;
  name: string;
  brand: string;
  category: string;
  subcategory: string;
  price: string;
  image?: string;
  featured?: boolean;
};

export function searchProductSummary(p: SearchProduct): SearchProduct {
  return {id:p.id,name:p.name,brand:p.brand,category:p.category,subcategory:p.subcategory,price:p.price,image:p.image,featured:p.featured};
}

type Destination = {label:string; context:string; href:string};
const catalogLink = (params: Record<string,string>) => "/products?" + new URLSearchParams(params).toString();

export function buildSuggestionIndex(products: SearchProduct[]) {
  const destinations = new Map<string, Destination>();
  const add = (label:string, context:string, params:Record<string,string>) => {
    if (!label) return;
    const href=catalogLink(params);
    if (!destinations.has(href)) destinations.set(href,{label,context,href});
  };
  const rows=products.map(product=>{
    if(product.category) {
      add(product.category,"Категория",{category:product.category});
      if(product.subcategory) add(product.subcategory,product.category,{category:product.category,subcategory:product.subcategory});
    }
    if(product.brand) add(product.brand,"Марка",{brand:product.brand});
    return {product,index:indexCatalogProduct({...product,description:"",searchText:undefined})};
  });
  return {rows,destinations:[...destinations.values()].map(item=>({...item,normalized:normalizeCatalogSearch(item.label)}))};
}

export function getSearchSuggestions(index: ReturnType<typeof buildSuggestionIndex>, query: string) {
  const normalized=normalizeCatalogSearch(query);
  if(normalized.length<2)return {products:[],destinations:[]};
  const match=createCatalogMatcher(query);
  const products=index.rows.flatMap(row=>{
    const score=match(row.index);
    return score===null?[]:[{product:row.product,score}];
  }).sort((a,b)=>b.score-a.score||Number(!!b.product.featured)-Number(!!a.product.featured)||a.product.name.localeCompare(b.product.name,"bg")).slice(0,6).map(row=>row.product);
  const destinations=index.destinations.filter(item=>item.normalized.includes(normalized))
    .sort((a,b)=>Number(b.normalized===normalized)-Number(a.normalized===normalized)||Number(b.normalized.startsWith(normalized))-Number(a.normalized.startsWith(normalized))||a.label.localeCompare(b.label,"bg"))
    .slice(0,3);
  return {products,destinations};
}
