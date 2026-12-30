import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reviewMerchantProduct, summarizeMerchantCatalog } from '../src/lib/merchant/catalogReview.ts';

const row = {id:'1',slug:'test',name:'Китара',short_description:'Описание',description:null,price_amount:99,currency:'EUR',brands:{name:'Brand'},categories:[{name:'Струнни'}],subcategories:{name:'Китари'},product_images:[{storage_path:'guitar.webp'}],stock_status:'available'};
test('complete metadata is not evidence of availability or checkout eligibility', () => {
  const report = summarizeMerchantCatalog([row]);
  assert.equal(report.total,1);
  assert.equal(report.basicComplete,1);
  assert.equal(report.approvedForExport,0);
  assert.equal(report.incomplete.length,0);
});
test('invalid prices, absent images, and blank or overly long text are detected', () => {
  for (const price_amount of [null, 0, -1, '12garbage', Infinity]) {
    assert.ok(reviewMerchantProduct({...row,price_amount}).missing.includes('price'));
  }
  assert.deepEqual(reviewMerchantProduct({...row,name:'x'.repeat(151),slug:' ',short_description:' ',description:null,price_amount:0,product_images:[{storage_path:' '}],brands:null,subcategories:null}).missing,
    ['title','link','description','price','image','brand','category']);
});
test('summary counts missing fields independently and retains all incomplete records', () => {
  const result = summarizeMerchantCatalog([row,{...row,id:'2',short_description:null},{...row,id:'3',product_images:[]}]);
  assert.equal(result.basicComplete,1);
  assert.equal(result.incomplete.length,2);
  assert.equal(result.fields.find(x=>x.key==='description').missing,1);
  assert.equal(result.fields.find(x=>x.key==='image').missing,1);
  assert.equal(result.approvedForExport,0);
});
