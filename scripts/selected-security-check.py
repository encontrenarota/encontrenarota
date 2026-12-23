"""Regression checks for private-photo revocation and latest-subscription report expiry.
Run after lovable auth-session with ordinary, then admin. Only changes explicitly-created test records.
Temporary credentials stay outside the repository and are deleted after checks.
"""
import asyncio, base64, datetime, json, re, sys, os
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

ROOT = Path(__file__).resolve().parents[1]
WORK = Path('/tmp/browser/selected-security')
WORK.mkdir(parents=True, exist_ok=True)
STATE = WORK / 'state.json'
CREDENTIAL = WORK / 'ordinary-session.json'

async def main():
    config = dict(re.findall(r'^([A-Z_]+)="([^"]*)"', (ROOT/'.env').read_text(), re.M))
    session = json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())
    base = config['SUPABASE_URL']
    mode = sys.argv[1]
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser, viewport={'width':1280,'height':1800})
        page = await context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        def headers(s):
            return {'apikey':config['SUPABASE_PUBLISHABLE_KEY'], 'Authorization':'Bearer '+s['access_token'], 'Prefer':'return=representation'}
        async def api(method, path, data=None, s=session):
            response = await context.request.fetch(base+path, method=method, headers=headers(s), **({'data':data} if data is not None else {}))
            return response.status, await response.json()
        async def private(method, pid, s=session):
            return await context.request.fetch('http://localhost:8080/api/photos/'+pid, method=method, headers={'Authorization':'Bearer '+s['access_token']})
        try:
            if mode=='ordinary':
                await page.goto('http://localhost:8080/painel', wait_until='domcontentloaded')
                await expect(page.get_by_role('heading', name='Você ainda não tem negócios', exact=True)).to_be_visible()
                CREDENTIAL.write_text(json.dumps(session)); os.chmod(CREDENTIAL,0o600)
                status, rows = await api('POST','/rest/v1/businesses', {'name':'Temporary selected security check','slug':'selected-security-'+session['user_id'],'category':'servicos','city':'toda-a-rota','owner_id':session['user_id']})
                assert status==201
                bid=rows[0]['id']; STATE.write_text(json.dumps({'business_id':bid}))
                path=session['user_id']+'/'+bid+'/test.png'
                image=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXioAAAAASUVORK5CYII=')
                response=await context.request.post(base+'/storage/v1/object/business-photos/'+path, headers={**headers(session),'Content-Type':'image/png'}, data=image)
                assert response.status==200
                status, rows=await api('POST','/rest/v1/business_photos',{'business_id':bid,'storage_path':path,'url':''})
                assert status==201
                pid=rows[0]['id']; STATE.write_text(json.dumps({'business_id':bid,'photo_id':pid,'path':path}))
                response=await private('GET',pid)
                assert response.status==200 and await response.body()==image
                assert response.headers['cache-control']=='private, no-store'
                status, result=await api('POST','/storage/v1/object/sign/business-photos/'+path,{'expiresIn':3600})
                assert status>=400, 'Owner must not mint reusable storage URLs'
                response=await context.request.get('http://localhost:8080/api/photos/'+pid)
                assert response.status==401
                await page.goto('http://localhost:8080/painel?id='+bid+'&aba=fotos',wait_until='domcontentloaded')
                await expect(page.get_by_role('heading',name='Temporary selected security check',exact=True)).to_be_visible()
                await expect(page.get_by_role('img',name='Foto 1',exact=True)).to_be_visible()
                assert (await page.get_by_role('img',name='Foto 1',exact=True).get_attribute('src')).startswith('data:image/')
                await page.screenshot(path=str(WORK/'owner-photos.png'))
                print('OK: owner uploads and sees private photo; anonymous read and direct signing blocked')
            else:
                await page.goto('http://localhost:8080/admin',wait_until='domcontentloaded')
                await expect(page.get_by_role('heading',name='Painel administrativo',exact=True)).to_be_visible()
                state=json.loads(STATE.read_text()); ordinary=json.loads(CREDENTIAL.read_text())
                bid=state['business_id']; pid=state['photo_id']
                status, rows=await api('PATCH','/rest/v1/businesses?id=eq.'+bid,{'plan':'premium','status':'publicado'})
                assert status==200 and len(rows)==1
                status, rows=await api('POST','/rest/v1/business_events',[{'business_id':bid,'kind':'view'},{'business_id':bid,'kind':'view'}])
                assert status==201
                async def report(s=ordinary):
                    status, report=await api('POST','/rest/v1/rpc/get_business_event_report',{'_business_id':bid,'_days':30},s)
                    assert status==200
                    return report
                result=await report(); assert result['totals']['view']==2 and len(result['daily'])==1
                print('OK: manually assigned premium plan without subscription keeps detailed reports')
                async def subscription(expiry, created):
                    status, rows=await api('POST','/rest/v1/business_plan_subscriptions',{'business_id':bid,'plan':'premium','expires_at':expiry,'created_at':created})
                    assert status==201
                await subscription('2000-01-01','2020-01-01T00:00:00Z')
                result=await report(); assert result['daily']==[] and result['totals']['view']==2
                assert len((await report(session))['daily'])==1
                print('OK: expired subscription blocks owner daily reports, preserves totals and admin access')
                await subscription('2099-01-01','2021-01-01T00:00:00Z')
                assert len((await report())['daily'])==1
                await subscription('2000-01-01','2022-01-01T00:00:00Z')
                assert (await report())['daily']==[]
                await subscription(datetime.datetime.now(datetime.timezone.utc).date().isoformat(),'2023-01-01T00:00:00Z')
                assert len((await report())['daily'])==1
                print('OK: latest subscription wins; renewed and expires-today plans allow daily reports')
                status, rows=await api('PATCH','/rest/v1/businesses?id=eq.'+bid,{'plan':'gratuito','status':'em_analise'})
                assert status==200
                assert (await report())['daily']==[]
                status, result=await api('POST','/rest/v1/rpc/admin_transfer_business',{'_business_id':bid,'_email':session['email']})
                assert status==200 and result=='ok'
                assert (await private('GET',pid,ordinary)).status==404
                assert (await private('DELETE',pid,ordinary)).status==404
                assert (await private('GET',pid)).status==200
                assert (await context.request.get('http://localhost:8080/api/public/photos/'+pid)).status==404
                print('OK: same old-owner session loses private photo read/delete immediately after transfer; admin still reads')
                assert (await private('DELETE',pid)).status==204
                status, rows=await api('DELETE','/rest/v1/businesses?id=eq.'+bid)
                assert status==200 and len(rows)==1
                STATE.unlink(); CREDENTIAL.unlink()
                print('OK: temporary photo, file, business, subscriptions and events removed')
            assert not errors, errors
        except Exception:
            print('FAILED at',page.url)
            print(await page.locator('body').aria_snapshot())
            await page.screenshot(path=str(WORK/'failure.png'))
            raise
        finally:
            await browser.close()

asyncio.run(main())
