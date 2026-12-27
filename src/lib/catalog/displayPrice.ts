/** Used for display filtering alone. Checkout and source price are unchanged. */
export function priceInEuro(label:string):number|null {
  const match=label.match(/^\s*([\d.,\s\u00a0\u202f]+)\s*(€|лв\.|EUR|BGN)/i);
  if(!match)return null;
  let numeric=match[1].replace(/\s/g,"");
  if(numeric.includes(","))numeric=numeric.replace(/\./g,"").replace(",",".");
  const amount=Number(numeric);
  if(!Number.isFinite(amount)||amount<0)return null;
  return /^(лв\.|BGN)$/i.test(match[2])?amount/1.95583:amount;
}
export function compareCatalogPrices(a:string,b:string,descending=false):number {
  const x=priceInEuro(a),y=priceInEuro(b);
  if(x===null)return y===null?0:1;
  if(y===null)return -1;
  return descending?y-x:x-y;
}
