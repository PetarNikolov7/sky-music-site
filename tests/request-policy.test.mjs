import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeCourierOffice,linkedProductSlug,requestHrefForProduct} from '../src/lib/order/requestPolicy.ts';

test('provider selection preserves completed street and authoritative city',()=>{
  const speedy={returnedOfficeJsonObject:{id:115,name:'БУРГАС - ИВАН БОГОРОВ',address:{streetName:'Иван Богоров',streetNo:'20',fullAddressString:'гр. Бургас ул. Иван Богоров No 20',siteName:'Бургас'}}};
  assert.deepEqual(normalizeCourierOffice(JSON.stringify(speedy),'speedy'),{officeId:'115',officeName:'БУРГАС - ИВАН БОГОРОВ',officeAddress:'гр. Бургас ул. Иван Богоров No 20',officeCity:'Бургас'});
  assert.equal(normalizeCourierOffice({id:115,address:{streetType:'ул.',streetName:'Иван Богоров',streetNo:'20'}},'speedy').officeAddress,'ул. Иван Богоров № 20');
  assert.equal(normalizeCourierOffice({id:115,address:{streetName:'Иван Богоров',localAddressString:'ул. Иван Богоров No 20'}},'speedy').officeAddress,'ул. Иван Богоров No 20');
  assert.deepEqual(normalizeCourierOffice({office:{code:'8004',name:'Бургас Лазур',address:'Бургас ж.к. Лазур ул. Копривщица №15',city:{name:'Бургас'}}},'econt'),{officeId:'8004',officeName:'Бургас Лазур',officeAddress:'Бургас ж.к. Лазур ул. Копривщица №15',officeCity:'Бургас'});
  assert.equal(normalizeCourierOffice({office:{name:'No id'}},'econt'),null);
  assert.equal(normalizeCourierOffice('invalid','speedy'),null);
});
test('request links preserve title and ID, edits never carry stale product ID',()=>{
  const name='Китара & модел +1',slug='guitar-1';
  const path=requestHrefForProduct(name,slug);
  const params=new URL(path,'https://www.skymusic.bg').searchParams;
  assert.equal(params.get('product'),name);assert.equal(params.get('productSlug'),slug);
  assert.equal(requestHrefForProduct(null,slug),'/request');
  assert.equal(linkedProductSlug(name,name,slug),slug);
  assert.equal(linkedProductSlug(` ${name} `,name,slug),slug);
  assert.equal(linkedProductSlug('Друг продукт',name,slug),'');
  assert.equal(linkedProductSlug('','',slug),'');
});
