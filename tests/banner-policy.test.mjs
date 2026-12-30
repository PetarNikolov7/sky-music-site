import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_SLIDES,selectHeroSlides,safeBannerHref,bannerInput,isManagedBanner,bannerImage} from '../src/lib/banners/bannerPolicy.ts';
const url='https://example.supabase.co',id='11111111-2222-4333-8444-555555555555';
const row=(extra={})=>({id,title:'Промоция',subtitle:'Разгледай',storage_bucket:'product-images',storage_path:'homepage-banners/'+id+'.webp',alt_text:'',target_href:'/products?category=Струнни',sort_order:10,is_active:true,starts_at:null,ends_at:null,updated_at:'2026-12-30T00:00:00Z',...extra});
test('banner links only allow intended store routes',()=>{
 for(const bad of ['https://evil.example/','//evil.example','/\\evil.example','/admin','/api/order','/products/%2f..','javascript:alert(1)','/products?x=%0a'])assert.equal(safeBannerHref(bad),null,bad);
 assert.equal(safeBannerHref('/products/'+id),'/products/'+id);
 assert.match(safeBannerHref('/products?category=Струнни'),/^\/products\?category=/);
});
test('only managed public image paths and valid active slides are accepted',()=>{
 assert.equal(isManagedBanner(row({storage_path:'products/'+id+'/photo.webp'})),false);
 assert.equal(isManagedBanner(row({storage_bucket:'site-assets',storage_path:'../foo.png'})),false);
 assert.equal(bannerImage(row(),url),url+'/storage/v1/object/public/product-images/homepage-banners/'+id+'.webp');
 assert.deepEqual(selectHeroSlides([],url),DEFAULT_SLIDES);
 assert.deepEqual(selectHeroSlides([row({is_active:false}),row({starts_at:'2099-01-01'}),row({target_href:'//evil.test'})],url),DEFAULT_SLIDES);
 const chosen=selectHeroSlides([row({sort_order:20}),row({id:'22222222-2222-4333-8444-555555555555',sort_order:1})],url);
 assert.equal(chosen[0].id,'22222222-2222-4333-8444-555555555555');assert.equal(chosen.length,2);
});
test('form validates all fields, bounds length and order',()=>{
 const form=new FormData();for(const [k,v] of Object.entries({title:'Китари',button:'Разгледай',href:'/products',sort_order:'10',is_active:'on'}))form.set(k,v);
 assert.equal(bannerInput(form).value.is_active,true);form.set('sort_order','-1');assert.ok(bannerInput(form).error);
 form.set('sort_order','0');form.set('title','x'.repeat(49));assert.ok(bannerInput(form).error);
});
