import test from 'node:test';
import assert from 'node:assert/strict';
import {filterOrders,parseOrderFilters,orderPage,orderHref,statusTone,courierLabel,formatPrice} from '../src/app/admin/orders/orderView.ts';
const sample=(n,status='new')=>({order_number:n,status,customer_name:'Тестов клиент',customer_phone:'+359 888 123 456',customer_email:'test@example.invalid',delivery_city:'Бургас',delivery_address:null,customer_note:'Тест',admin_note:null,courier:'econt',courier_office_name:'Тестов офис',order_items:[{product_name:'Yamaha C40',quantity:1}]});
test('order filter validates inputs and preserves existing search plus phone normalization',()=>{
 assert.deepEqual(parseOrderFilters({status:['new'],q:'  Yamaha  ',page:'-5'}),{status:'all',q:'Yamaha',page:1});
 const rows=[sample(101),sample(102,'completed'),sample(103,'shipped')];
 assert.deepEqual(filterOrders(rows,'active','YAMAHA').map(x=>x.order_number),[101,103]);
 assert.equal(filterOrders(rows,'all','888123456').length,3);
 assert.deepEqual(filterOrders(rows,'all','#102').map(x=>x.order_number),[102]);
 assert.equal(filterOrders(rows,'all','Еконт').length,3);
 assert.equal(filterOrders(rows,'cancelled','').length,0);
});
test('pagination clamps out of range and keeps query/status',()=>{
 const rows=Array.from({length:53},(_,i)=>sample(i+1));
 assert.equal(orderPage(rows,1).items.length,25);
 const last=orderPage(rows,999);
 assert.deepEqual([last.page,last.pages,last.from,last.to,last.items.length],[3,3,51,53,3]);
 assert.equal(orderPage([],4).from,0);
 assert.equal(orderHref('new','Yamaha',2),'/admin/orders?status=new&q=Yamaha&page=2');
});
test('display does not fabricate price or status',()=>{
 assert.equal(formatPrice(null,'EUR'),'—');assert.equal(courierLabel('speedy'),'Спиди');assert.equal(statusTone('unknown'),'unknown');
});
