"""Live security regression checks. Run after minting a session, with ordinary or admin.
Creates/removes only explicit temporary test rows; never changes existing businesses.
"""
import asyncio, base64, json, re, sys
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

ROOT = Path(__file__).resolve().parents[1]
STATE = Path('/tmp/browser/security/test-state.json')
config = dict(re.findall(r'^([A-Z_]+)="([^"]*)"', (ROOT / '.env').read_text(), re.M))
session = json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())
mode = sys.argv[1]

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser, viewport={"width":1280,"height":1800})
        page = await context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        base = config['SUPABASE_URL']
        headers = {'apikey': config['SUPABASE_PUBLISHABLE_KEY'], 'Authorization': 'Bearer '+session['access_token'], 'Prefer':'return=representation'}
        async def api(method, path, data=None, authenticated=True):
            h = headers if authenticated else {'apikey':config['SUPABASE_PUBLISHABLE_KEY']}
            response = await context.request.fetch(base+path, method=method, headers=h, **({'data':data} if data is not None else {}))
            return response.status, await response.json()
        try:
            await page.goto('http://localhost:8080/admin', wait_until='domcontentloaded')
            if mode == 'ordinary':
                await expect(page.get_by_role('heading', name='Acesso restrito', exact=True)).to_be_visible()
                status, role = await api('POST','/rest/v1/rpc/has_role', {'_user_id':session['user_id'],'_role':'admin'})
                assert status == 200 and role is False
                status, result = await api('POST','/rest/v1/rpc/admin_transfer_business', {'_business_id':'00000000-0000-4000-8000-000000000000','_email':'security-test@example.com'})
                assert status >= 400
                status, result = await api('POST','/rest/v1/rpc/expire_business_plan_subscriptions', {})
                assert status >= 400
                status, result = await api('POST','/storage/v1/object/list/commercial-banners', {'prefix':'','limit':10,'offset':0})
                assert status >= 400 or result == []
                print('OK: ordinary account denied admin UI, transfer, expiry, and banner listing')
                status, rows = await api('POST','/rest/v1/businesses', {'name':'Temporary security check','slug':'temporary-security-'+session['user_id'],'category':'servicos','city':'toda-a-rota','owner_id':session['user_id'],'plan':'premium','verified':True,'status':'publicado'})
                assert status == 201
                business = rows[0]; STATE.write_text(json.dumps({'business_id':business['id']}))
                assert business['plan']=='gratuito' and business['verified'] is False and business['status']=='em_analise'
                status, result = await api('POST','/rest/v1/business_photos', {'business_id':business['id'],'storage_path':session['user_id']+'/00000000-0000-4000-8000-000000000000/file.webp','url':''})
                assert status >= 400 and 'Arquivo de foto inválido' in result.get('message','')
                storage_path = session['user_id']+'/'+business['id']+'/check.png'
                image = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXioAAAAASUVORK5CYII=')
                response = await context.request.post(base+'/storage/v1/object/business-photos/'+storage_path, headers={**headers,'Content-Type':'image/png'}, data=image)
                assert response.status == 200
                status, result = await api('POST','/storage/v1/object/sign/business-photos/'+storage_path, {'expiresIn':60})
                assert status >= 400
                status, rows = await api('POST','/rest/v1/business_photos', {'business_id':business['id'],'storage_path':storage_path,'url':''})
                assert status == 201
                photo_id = rows[0]['id']
                response = await context.request.get('http://localhost:8080/api/photos/'+photo_id, headers={'Authorization':headers['Authorization']})
                assert response.status == 200 and await response.body() == image
                response = await context.request.delete('http://localhost:8080/api/photos/'+photo_id, headers={'Authorization':headers['Authorization']})
                assert response.status == 204
                print('OK: owner uploads, views and removes own photo through current-session checks; signing denied')
                status, rows = await api('PATCH','/rest/v1/businesses?id=eq.'+business['id'], {'description':'Temporary security test'})
                assert status == 200 and len(rows)==1
                status, rows = await api('GET','/rest/v1/businesses?id=eq.'+business['id']+'&select=id', authenticated=False)
                assert status == 200 and rows == []
                print('OK: owner edits own pending business; plan escalation, wrong photo path, and anonymous draft reads blocked')
            else:
                await expect(page.get_by_role('heading', name='Painel administrativo', exact=True)).to_be_visible()
                status, role = await api('POST','/rest/v1/rpc/has_role', {'_user_id':session['user_id'],'_role':'admin'})
                assert status == 200 and role is True
                status, rows = await api('GET','/rest/v1/business_plan_subscriptions?select=id&limit=1')
                assert status == 200
                if STATE.exists():
                    business_id = json.loads(STATE.read_text())['business_id']
                    status, rows = await api('DELETE','/rest/v1/businesses?id=eq.'+business_id)
                    assert status == 200 and len(rows)==1
                    STATE.unlink()
                print('OK: owner administrator recognized and test data removed')
                await page.goto('http://localhost:8080/', wait_until='domcontentloaded')
                await expect(page.get_by_role('navigation',name='Principal',exact=True)).to_be_visible()
                status, photos = await api('GET','/rest/v1/business_photos?select=id&storage_path=not.is.null&limit=1', authenticated=False)
                assert status==200 and len(photos)==1
                response = await context.request.get('http://localhost:8080/api/public/photos/'+photos[0]['id'])
                assert response.status==200 and response.headers['cache-control']=='no-store'
                response = await context.request.get('http://localhost:8080/api/public/photos/not-a-uuid')
                assert response.status==404
                print('OK: published photo endpoint returns image; invalid identifier denied')
            assert not errors, errors
        except Exception:
            print(await page.locator('body').aria_snapshot())
            raise
        finally:
            await browser.close()

asyncio.run(main())
