import { test } from 'node:test';
import assert from 'node:assert/strict';
import { googleProductCategory, storeStructuredData, displayedOffer, merchantShippingService } from '../src/lib/seo/site.ts';

test('specific instruments, accessories and audio products use typed Google codes; ambiguous items omit category', () => {
  for (const [main, sub, code] of [
    ['Струнни','Акустични китари','54'], ['Клавишни','Дигитални пиана','54'],
    ['Струнни','Струни за бас китара','55'], ['Ударни','Палки за барабани','55'],
    ['Микрофони','Студийни микрофони','234'], ['Озвучаване','Тонколони','249'],
    ['Студио','Слушалки','505771']
  ]) {
    assert.deepEqual(googleProductCategory(main,sub), { '@type':'CategoryCode', inCodeSet:'https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt',codeValue:code });
  }
  assert.equal(googleProductCategory('Струнни','Непозната категория'),undefined);
  assert.equal(googleProductCategory('Аксесоари','Кабели и конектори'),undefined);
  assert.equal(googleProductCategory('Студио','constructor'),undefined);
});
test('merchant policy links to actual terms and does not fabricate rates, dates, reviews or availability', () => {
  const store=storeStructuredData();
  assert.equal(store.hasMerchantReturnPolicy.merchantReturnLink,'https://www.skymusic.bg/returns-claims');
  const shipping=merchantShippingService();
  assert.equal(shipping.shippingConditions.shippingDestination.addressCountry,'BG');
  assert.equal(shipping.url,'https://www.skymusic.bg/delivery-payment');
  assert.equal(shipping.shippingConditions.shippingRate,undefined);
  assert.equal(shipping.shippingConditions.transitTime,undefined);
  assert.deepEqual(displayedOffer('150,00 € / 293,37 лв.'),{price:'150.00',priceCurrency:'EUR'});
});
