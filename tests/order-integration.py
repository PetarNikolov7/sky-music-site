"""Local-only order integration qualification. No production services or emails."""
import http.server, json, os, subprocess, threading, time, urllib.request, urllib.error, urllib.parse
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
LOG=[]
MODE='ok'
PROD={'id':'fixture-product','name':'Тестов инструмент','sku':'FIX-1','price_amount':199.95,'currency':'EUR'}
class Fixture(http.server.BaseHTTPRequestHandler):
 def respond(self,status,payload=None):
  body=json.dumps(payload,ensure_ascii=False).encode() if payload is not None else b''
  self.send_response(status);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
 def do_GET(self):
  p=urllib.parse.urlparse(self.path);q=urllib.parse.parse_qs(p.query)
  if p.path=='/rest/v1/products':
   assert q.get('is_published')==['eq.true'];self.respond(200,[PROD] if q.get('slug')==['eq.fixture'] else [])
  else:self.respond(404,{})
 def do_POST(self):
  data=json.loads(self.rfile.read(int(self.headers['Content-Length'])));p=urllib.parse.urlparse(self.path).path;LOG.append((p,data))
  if p=='/rest/v1/orders':self.respond(201,{'id':'fixture-order','order_number':321})
  elif p=='/rest/v1/order_items':self.respond(400,{'message':'fixture item failure','code':'23514'}) if MODE=='itemfail' else self.respond(201)
  elif p=='/emails':self.respond(400,{'name':'validation_error','message':'fixture mail failure'}) if MODE=='mailfail' else self.respond(200,{'id':'fixture-mail'})
  else:self.respond(404,{})
 def do_DELETE(self):LOG.append(('DELETE',self.path));self.respond(204)
 def log_message(self,*args):pass

def main():
 global MODE
 server=http.server.ThreadingHTTPServer(('127.0.0.1',17649),Fixture);threading.Thread(target=server.serve_forever,daemon=True).start()
 env=dict(os.environ,NEXT_PUBLIC_SUPABASE_URL='http://127.0.0.1:17649',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='local-test-only',SUPABASE_SERVICE_ROLE_KEY='local-test-only',RESEND_API_KEY='re_test_only',RESEND_BASE_URL='http://127.0.0.1:17649',ORDER_SENDER_EMAIL='test@example.invalid',ORDER_RECEIVER_EMAIL='test@example.invalid',NEXT_TELEMETRY_DISABLED='1')
 base=dict(product='Клиентско име',productSlug='fixture',name='ТЕСТ',phone='0000000000',email='test@example.invalid',deliveryMethod='Вземане от магазина',note='<TEST>')
 with open('/tmp/sky-order-local.log','w') as log:
  proc=subprocess.Popen(['node','node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','17650'],cwd=ROOT,env=env,stdout=log,stderr=log)
  try:
   for _ in range(40):
    try:
     urllib.request.urlopen('http://127.0.0.1:17650/request',timeout=2).close();break
    except OSError:time.sleep(.4)
   else:raise RuntimeError('Server not ready')
   def post(**fields):
    LOG.clear();req=urllib.request.Request('http://127.0.0.1:17650/api/order',data=json.dumps(dict(base,**fields)).encode(),headers={'Content-Type':'application/json'},method='POST')
    try:
     with urllib.request.urlopen(req,timeout=12) as r:return r.status,json.load(r)
    except urllib.error.HTTPError as e:return e.code,json.load(e)
   def success(method,kind,courier=None,**extra):
    status,result=post(deliveryMethod=method,**extra);assert status==200 and result['success'] and result['emailSent'] and result['orderNumber']==321,(status,result)
    assert result['publicProduct']=={'name':PROD['name'],'slug':'fixture'}
    assert [p for p,_ in LOG]==['/rest/v1/orders','/rest/v1/order_items','/emails'],LOG
    order,item,mail=[data for _,data in LOG];assert order['fulfillment_method']==kind and order['courier']==courier
    assert item['product_name']==PROD['name'] and item['product_sku']==PROD['sku'] and item['unit_price_amount']==PROD['price_amount']
    assert PROD['name'] in mail['subject'] and '&lt;TEST&gt;' in mail['html'] and mail['to']==['test@example.invalid'];assert order['courier_office_id']==extra.get('courierOfficeId');print('PASS',kind,courier or '',flush=True)
   success('Вземане от магазина','pickup_store')
   for label,courier in [('Еконт','econt'),('Спиди','speedy')]:success('Доставка до офис на куриер','courier_office',courier,courierProvider=label,city='Бургас',courierOfficeId='FIX-123',courierOfficeName='Тестов офис',courierOfficeAddress='Тестов адрес')
   success('Доставка до адрес','courier_address','econt',courierProvider='Еконт',city='Бургас',address='Тестов адрес')
   success('Ще уточним допълнително','to_confirm')
   for fields in [dict(name=''),dict(email='bad'),dict(deliveryMethod='Доставка до офис на куриер',courierProvider='Еконт',city='Бургас')]:assert post(**fields)[0]==400 and not LOG
   assert post(website='spam')==(200,{'success':True}) and not LOG
   status,result=post(productSlug='',product='Свободен текст');assert status==200 and result['publicProduct'] is None
   assert result['orderNumber']==321
   assert post(productSlug='unpublished')[0]==500 and not LOG
   print('PASS invalid input, spam trap and unpublished product',flush=True)
   MODE='mailfail';status,result=post();assert status==200 and result['success'] and not result['emailSent'];assert len(LOG)==3;print('PASS email failure preserves order',flush=True)
   MODE='itemfail';assert post()[0]==500;assert [p for p,_ in LOG]==['/rest/v1/orders','/rest/v1/order_items','DELETE'];print('PASS failed item removes incomplete order',flush=True)
  finally:proc.terminate();proc.wait(timeout=10);server.shutdown()
if __name__=='__main__':main()
