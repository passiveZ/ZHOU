"""Run with Python 3.10+ and websockets 15 or 16 on a trusted private LAN."""
import asyncio
import secrets
import socket
from pathlib import Path
from http import HTTPStatus
from websockets.asyncio.server import serve
from websockets.exceptions import ConnectionClosed

root = Path(__file__).resolve().parent
room = '/' + secrets.token_urlsafe(18) + '/'
clients = []
files = {'index.html':'text/html; charset=utf-8'}
for name in ['game','skills','combat','extra','tricks','lan','teams','assist']:
    files[name+'.js'] = 'application/javascript'
for name in ['arena','faces','challengers','relay','season']:
    files[name+'.jpg'] = 'image/jpeg'

def request(conn, req):
    if req.path == room+'sync' and req.headers.get('Origin') == 'http://'+req.headers.get('Host',''):
        return None
    if req.path.startswith(room):
        name = req.path[len(room):].split("?", 1)[0] or 'index.html'
        if name in files:
            response = conn.respond(HTTPStatus.OK,'')
            response.body = (root/name).read_bytes()
            for key,value in [('Content-Length',str(len(response.body))),('Content-Type',files[name]),('Cache-Control','no-store'),('Referrer-Policy','no-referrer')]:
                if key in response.headers: del response.headers[key]
                response.headers[key] = value
            return response
    return conn.respond(HTTPStatus.NOT_FOUND,'Room not found')

async def relay(conn):
    if len(clients)>=2:
        await conn.close(4001,'Room full')
        return
    clients.append(conn)
    try:
        if len(clients)==2:
            await clients[0].send('host')
            await clients[1].send('join')
        async for packet in conn:
            if len(clients)==2 and conn in clients and isinstance(packet,str):
                await clients[1-clients.index(conn)].send(packet)
    except ConnectionClosed:
        pass
    finally:
        if conn in clients:
            clients.remove(conn)
            if clients:
                await clients.pop().close(4002,'Peer left')

async def main():
    async with serve(relay,'0.0.0.0',8787,process_request=request,max_size=64000,compression=None):
        print('房主先打开 http://127.0.0.1:8787'+room,flush=True)
        addresses=set(socket.gethostbyname_ex(socket.gethostname())[2])
        for ip in addresses:
            if not ip.startswith('127.'):
                print('对手打开 http://'+ip+':8787'+room,flush=True)
        print('若未显示正确地址，把 127.0.0.1 换成房主的局域网 IPv4 地址。按 Ctrl+C 关闭房间。',flush=True)
        await asyncio.Future()

if __name__=='__main__':
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
