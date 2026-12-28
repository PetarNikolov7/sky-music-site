import type { CatalogProduct } from "./supabaseCatalog";
import { priceInEuro } from "./displayPrice";

type Source = Pick<CatalogProduct, "slug" | "name" | "category" | "subcategory">;
export type AccessoryRule = { category: string; subcategory: string; matches?: (name: string) => boolean };
const rule = (category:string,subcategory:string,pattern?:RegExp,exclude?:RegExp):AccessoryRule => ({
  category,subcategory,...(pattern||exclude?{matches:(name:string)=>(!pattern||pattern.test(name))&&(!exclude||!exclude.test(name))}:{})
});
const tuner = rule("Аксесоари","Тунери и метрономи",/тунер/i);
const musicStand = rule("Аксесоари","Нотни пултове");
const headphones = rule("Студио","Слушалки");
const guitarStand = rule("Струнни","Стойки",/китар/i);
const instrumentCable = rule("Аксесоари","Кабели и конектори",/инструментален кабел|кабел жак\/жак/i);
const micCable = rule("Аксесоари","Кабели и конектори",/микрофонен кабел|кабел канон\/канон/i);
const keyboardStand = rule("Клавишни","Стойки",/стойка за клавир/i);
const sustain = rule("Клавишни","Педали",/сустейн/i);
const drumsticks = rule("Ударни","Палки за барабани",/палки за барабани/i);
const drumThrone = rule("Ударни","Столчета за барабани");
const partialString = /допълнителн|единична/i;
const guitarStrings = (type:string)=>rule("Струнни",`Струни за ${type} китара`,undefined,partialString);
const guitarCase = (type:RegExp,sourceName:string):AccessoryRule => ({
  category:"Струнни",subcategory:"Калъфи за китари",matches:name=>{
    if(!type.test(name))return false;
    const sourceSize=sourceName.match(/\b[1-4]\/4\b|\b1\/2\b/)?.[0];
    const caseSize=name.match(/\b[1-4]\/4\b|\b1\/2\b/)?.[0];
    return sourceSize&&sourceSize!=="4/4"?caseSize===sourceSize:!caseSize||caseSize==="4/4";
  }
});
const capos = rule("Струнни","Каподастери");

// These are suggestions by instrument type, not a promise of exact fit.
export function complementaryRules(source: Source): AccessoryRule[] {
  const {category,subcategory,name}=source;
  if(category==="Струнни"){
    switch(subcategory){
      case "Акустични китари": return [guitarStrings("акустична"),guitarCase(/акустична китара/i,name),tuner,capos];
      case "Класически китари": return [guitarStrings("класическа"),guitarCase(/класическа китара|калъф за 3\/4 класическа китара/i,name),tuner,musicStand];
      case "Електрически китари": return [guitarStrings("електрическа"),instrumentCable,guitarCase(/електрическа китара/i,name),guitarStand];
      case "Бас китари": return [guitarStrings("бас"),instrumentCable,guitarCase(/бас китара/i,name),guitarStand];
      case "Китари за деца": return [tuner,musicStand];
      case "Укулеле": return [rule("Струнни","Струни за укулеле",undefined,partialString),tuner,musicStand];
      case "Цигулки": return [tuner,musicStand];
      case "Усилватели за китара": case "Ефекти и процесори": return [instrumentCable];
    }
  }
  if(category==="Клавишни"){
    if(["Дигитални пиана","Професионални аранжори","Преносими клавири","Синтезатори"].includes(subcategory))
      return [keyboardStand,sustain,headphones,rule("Клавишни","Столчета")];
    if(subcategory==="MIDI клавиатури")return [keyboardStand];
  }
  if(category==="Ударни"){
    if(subcategory==="Барабани")return [drumsticks,drumThrone];
    if(subcategory==="Електронни барабани")return [drumsticks,headphones,drumThrone];
  }
  if(category==="Духови"){
    if(subcategory==="Саксофони"){
      const kind=/(алт|alto)/i.test(name)?/алт|alto/i:/(тенор|tenor)/i.test(name)?/тенор|tenor/i:/(сопран|soprano)/i.test(name)?/сопран|soprano/i:/(баритон|baritone)/i.test(name)?/баритон|baritone/i:undefined;
      return [...(kind?[rule("Духови","Платъци за саксофон",kind)]:[]),musicStand,tuner];
    }
    if(subcategory==="Кларинети"){
      return [...(/\bbb\b/i.test(name)?[rule("Духови","Платъци за кларинет",/\bbb\b/i)]:[]),rule("Духови","Стойки за духови инструменти",/кларинет/i),musicStand];
    }
    if(subcategory==="Тромпети")return [rule("Духови","Смазки и препарати",/масло за пистони|масло за машинки/i),musicStand];
    if(subcategory==="Флейти")return [musicStand,tuner];
  }
  if(category==="Микрофони"){
    const stand=rule("Микрофони","Стойки и аксесоари за микрофони",/стойка за микрофон/i);
    if(subcategory==="Кабелни микрофони")return [stand,micCable];
    if(subcategory==="Студийни микрофони")return [stand,rule("Микрофони","Стойки и аксесоари за микрофони",/поп филтър/i),micCable,headphones];
  }
  if(category==="Озвучаване"){
    if(subcategory==="Тонколони"&&!/субуфер|subwoofer|басова|басов модул/i.test(name))return [rule("Озвучаване","Стойки за тонколони")];
    if(subcategory==="Смесителни пултове")return [headphones,micCable];
  }
  if(category==="Студио"&&subcategory==="Аудио интерфейси")return [headphones,micCable,instrumentCable];
  return [];
}

export function selectComplementaryProducts(source:Source,candidates:readonly CatalogProduct[],rules:readonly AccessoryRule[]=complementaryRules(source)):CatalogProduct[]{
  const eligible=candidates.filter(p=>p.slug!==source.slug&&p.status!=="Изчерпан"&&!!p.image&&(priceInEuro(p.price)??0)>0)
    .sort((a,b)=>Number(b.status==="Наличен")-Number(a.status==="Наличен")||(priceInEuro(a.price)??0)-(priceInEuro(b.price)??0)||a.slug.localeCompare(b.slug));
  const groups=rules.map(r=>eligible.filter(p=>p.category===r.category&&p.subcategory===r.subcategory&&(!r.matches||r.matches(p.name))));
  const selected:CatalogProduct[]=[];
  const seen=new Set<string>();
  // Take one from each accessory type before adding additional options.
  for(let depth=0;selected.length<4&&groups.some(g=>g.length>depth);depth++){
    for(const group of groups){
      const p=group[depth];
      if(!p||seen.has(p.slug))continue;
      selected.push(p);seen.add(p.slug);
      if(selected.length===4)break;
    }
  }
  return selected;
}
