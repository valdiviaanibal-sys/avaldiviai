#!/usr/bin/env python3
"""Ayudante de Maletín de Redes para Termux. (c) 2026 Anibal Valdivia.

Escucha solo dentro de este teléfono (127.0.0.1) y solo atiende a la app de avaldiviai.cl.
No recibe comandos ni direcciones: revisa la red WiFi a la que el teléfono está conectado, si es
privada, y desde afuera solo la dirección pública que él mismo tomó en ese WiFi hace menos de 3 horas.
"""
import fcntl, ipaddress, json, os, re, shutil, signal, socket, struct, subprocess, sys, tempfile, threading, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

VERSION = 3
PUERTO = 8765
ORIGENES = {'https://avaldiviai.cl'} | set(filter(None, os.environ.get('MALETIN_ORIGEN', '').split(',')))
PUERTOS = ('21-23,25,53,69,80,81,88,110,111,135,139,143,161,389,443,445,512-515,548,554,587,631,993,995,1080,1433,1723,1883,1900,'
           '2000,2323,2375,3000,3306,3389,5000,5001,5060,5432,5555,5900,5985,6379,7547,8000,8008,8080,8081,8088,8123,8291,8443,'
           '8728,8888,9000,9100,9200,10000,27017,34567,37777,49152')
DEEP = 'ssl-enum-ciphers,ssl-cert,smb-protocols,smb2-security-mode,smb-vuln-ms17-010,ftp-anon,telnet-encryption,rdp-ntlm-info,http-server-header'
PRIVADAS = [ipaddress.ip_network(x) for x in ('10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16')]
candado = threading.Lock()
E = {'id': 0, 'activo': False, 'fase': '', 'pct': 0, 'error': '', 'res': None}
proc = None


class Aviso(Exception):
    pass


def prog(nombre):
    r = shutil.which(nombre) or ('/system/bin/' + nombre if os.path.exists('/system/bin/' + nombre) else None)
    if not r:
        raise Aviso('Falta instalar "%s". Vuelve a pegar la línea de instalación en Termux.' % nombre)
    return r


def interfaz():
    """Dirección y máscara del WiFi. No depende de 'ip', que Android bloquea."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)

    def leer(nom, op):
        return socket.inet_ntoa(fcntl.ioctl(s.fileno(), op, struct.pack('256s', nom.encode()[:15]))[20:24])
    try:
        nombres = [n for _, n in socket.if_nameindex()]
    except OSError:
        nombres = []
    fijos = os.environ.get('MALETIN_IF', '').split(',') if os.environ.get('MALETIN_IF') else ['wlan0', 'wlan1', 'wlan2', 'eth0']
    for n in fijos + [x for x in nombres if x.startswith(('wlan', 'eth')) and x not in fijos]:
        try:
            ip, masc = leer(n, 0x8915), leer(n, 0x891b)
        except OSError:
            continue
        if any(ipaddress.ip_address(ip) in p for p in PRIVADAS):
            return ip, ipaddress.ip_network(ip + '/' + masc, strict=False)
    raise Aviso('No encuentro una red WiFi. Conecta el teléfono al WiFi del cliente e intenta de nuevo.')


def correr(cmd, espera, cada=None):
    global proc
    p = subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors='replace', start_new_session=True)
    proc = p
    reloj = threading.Timer(espera, lambda: matar(p))
    reloj.start()
    sal = []
    try:
        for l in p.stdout:
            sal.append(l)
            if cada:
                cada(l)
        p.wait()
    finally:
        reloj.cancel()
        proc = None
    if not E['activo']:
        raise Aviso('Revisión detenida.')
    return ''.join(sal[-400:])


def matar(p):
    try:
        os.killpg(p.pid, signal.SIGTERM)
    except (OSError, AttributeError):
        pass


def ping(ip, n=20):
    t = correr([prog('ping'), '-c', str(n), '-i', '0.2', '-W', '2', ip], 30)
    r = re.search(r'(\d+) packets transmitted, (\d+) (?:packets )?received', t)
    m = re.search(r'= [\d.]+/([\d.]+)/', t)
    if not r:
        return {'ip': ip, 'perdida': None, 'ms': None}
    env, rec = int(r[1]), int(r[2])
    return {'ip': ip, 'perdida': round(100 * (env - rec) / max(env, 1)), 'ms': float(m[1]) if m else None}


def router(red):
    """El primer salto hacia internet es el router."""
    t = correr([prog('ping'), '-c', '1', '-t', '1', '-W', '2', '1.1.1.1'], 6)
    r = re.search(r'From (?:\S+ \()?(\d+\.\d+\.\d+\.\d+)', t)
    if r and ipaddress.ip_address(r[1]) in red:
        return r[1], True
    return str(red.network_address + 1), False


def dns():
    t = time.time()
    with ThreadPoolExecutor(1) as x:
        f = x.submit(socket.getaddrinfo, 'www.google.com', 443, socket.AF_INET)
        try:
            f.result(8)
            return {'ok': True, 'ms': round((time.time() - t) * 1000)}
        except Exception:
            return {'ok': False, 'ms': None}


def web():
    t = time.time()
    try:
        socket.create_connection(('1.1.1.1', 443), 5).close()
        return {'ok': True, 'ms': round((time.time() - t) * 1000)}
    except OSError:
        return {'ok': False, 'ms': None}


def nombres(ips):
    x = ThreadPoolExecutor(16)
    fs = {i: x.submit(socket.gethostbyaddr, i) for i in ips}
    fin, r = time.time() + 6, {}
    for i, f in fs.items():
        try:
            r[i] = f.result(max(0, fin - time.time()))[0]
        except Exception:
            pass
    x.shutdown(wait=False, cancel_futures=True)
    return {k: v for k, v in r.items() if v != k}


def nmap(args, desde, hasta, espera):
    f = tempfile.NamedTemporaryFile(suffix='.xml', delete=False)
    f.close()

    def cada(l):
        r = re.search(r'About ([\d.]+)% done', l)
        if r:
            E['pct'] = max(E['pct'], round(desde + (hasta - desde) * float(r[1]) / 100))
    try:
        t = correr([prog('nmap'), '--unprivileged', '-n', '-T4', '--stats-every', '2s'] + args + ['-oX', f.name], espera, cada)
        with open(f.name, encoding='utf-8', errors='replace') as h:
            x = h.read()
        if '</nmaprun>' not in x:
            raise Aviso('Nmap no terminó. ' + (t.strip().splitlines() or ['Intenta de nuevo.'])[-1][:160])
        E['pct'] = max(E['pct'], hasta)
        return x
    finally:
        os.unlink(f.name)


def perimetro():
    """Redes WiFi vecinas (lectura pasiva). Con Termux en segundo plano, Android entrega la lista vacia."""
    if not shutil.which('termux-wifi-scaninfo'):
        return {'error': 'Falta Termux:API. Instala la app desde F-Droid y pega otra vez la linea de instalacion en Termux.'}
    ci, txt = {}, ''
    try: ci = json.loads(subprocess.run(['termux-wifi-connectioninfo'], capture_output=True, text=True, timeout=5).stdout or '{}')
    except Exception: pass
    if not isinstance(ci, dict): ci = {}
    try:
        q = subprocess.run(['termux-wifi-scaninfo'], capture_output=True, text=True, timeout=8)
        txt = (q.stdout or '') + (q.stderr or '')
        sc = json.loads(q.stdout or '[]')
    except subprocess.TimeoutExpired:
        return {'segundo': True, 'motivo': 'Termux:API no respondio'}
    except Exception: sc = []
    if 'Google Play' in txt:
        return {'error': 'Tu Termux es el de Google Play y no puede leer el WiFi. Desinstalalo e instala Termux y Termux:API desde F-Droid.'}
    if isinstance(sc, dict):
        e = str(sc.get('error') or sc.get('API_ERROR') or '')
        if 'permission' in e.lower():
            return {'error': 'Falta un permiso. En Ajustes, Aplicaciones, Termux:API, Permisos, activa Ubicacion.'}
        if 'location' in e.lower():
            return {'error': 'La ubicacion del telefono esta apagada. Enciendela y vuelve a tocar el boton.'}
        sc = []
    if not isinstance(sc, list): sc = []
    def canal(f):
        try: f = int(f)
        except Exception: return 0
        if 2412 <= f <= 2484: return 14 if f == 2484 else (f - 2407) // 5
        if 5000 <= f <= 5900: return (f - 5000) // 5
        return 0
    redes = []
    for n in sc:
        cap = str(n.get('capabilities', '')).upper()
        seg = 'wpa3' if ('WPA3' in cap or 'SAE' in cap) else 'wpa2' if ('WPA2' in cap or 'RSN' in cap) else 'wpa' if 'WPA' in cap else 'wep' if 'WEP' in cap else 'abierta'
        f = n.get('frequency') or n.get('frequency_mhz') or n.get('frequency_MHz') or 0
        redes.append({'ssid': n.get('ssid') or '', 'bssid': (n.get('bssid') or '').lower(), 'nivel': n.get('rssi', n.get('level', n.get('signal_strength', 0))), 'canal': canal(f), 'seg': seg, 'wps': 'WPS' in cap})
    if not redes:
        return {'segundo': True, 'motivo': 'Android entrego la lista vacia'}
    ssid, bssid = ci.get('ssid') or '', (ci.get('bssid') or '').lower()
    if 'unknown' in ssid.lower() or bssid == '02:00:00:00:00:00': ssid, bssid = '', ''
    return {'ssid': ssid, 'bssid': bssid, 'redes': redes, 'f': int(time.time() * 1000)}


VISTO = None    # ultima lista de redes obtenida
VIGILA = 0      # hasta cuando seguir intentando
vig = threading.Lock()


def vigilar(seg):
    """Reintenta un rato: apenas la persona abre Termux, Android entrega las redes y quedan guardadas."""
    global VIGILA
    with vig:
        corre = VIGILA > time.time()
        VIGILA = time.time() + seg
    if corre:
        return

    def vuelta():
        global VISTO, VIGILA
        while VIGILA > time.time():
            r = perimetro()
            if r.get('redes'):
                VISTO = r
                break
            if r.get('error'):
                break
            time.sleep(2)
        VIGILA = 0
    threading.Thread(target=vuelta, daemon=True).start()


def reciente(seg):
    return VISTO if VISTO and time.time() * 1000 - VISTO['f'] < seg * 1000 else None


def ver_redes():
    global VISTO
    r = perimetro()
    if r.get('redes'):
        VISTO = r
    elif r.get('segundo'):
        g = reciente(300)
        if g:
            return {**g, 'guardado': True}
        vigilar(150)
    return r


def wifi_info():
    """Seguridad del WiFi conectado (best-effort, necesita Termux:API)."""
    try:
        import json as J
        if not shutil.which('termux-wifi-connectioninfo'):
            return None
        ci = J.loads(subprocess.run(['termux-wifi-connectioninfo'], capture_output=True, text=True, timeout=8).stdout or '{}')
        ssid, bssid = ci.get('ssid') or '', (ci.get('bssid') or '').lower()
        seg, wps = '', False
        try:
            sc = J.loads(subprocess.run(['termux-wifi-scaninfo'], capture_output=True, text=True, timeout=10).stdout or '[]')
            cap = next((n.get('capabilities', '') for n in sc if (n.get('bssid') or '').lower() == bssid), '').upper()
            seg = 'wpa3' if 'WPA3' in cap else 'wpa2' if 'WPA2' in cap else 'wpa' if 'WPA' in cap else 'wep' if 'WEP' in cap else 'abierta' if cap else ''
            wps = 'WPS' in cap
        except Exception:
            pass
        return {'ssid': ssid, 'seg': seg, 'wps': wps}
    except Exception:
        return None


def trabajo(modo, deep=False):
    despierto = shutil.which('termux-wake-lock')
    try:
        if despierto:
            subprocess.run([despierto], timeout=5, check=False)
        E.update(fase='Buscando la red', pct=2)
        ip, red = interfaz()
        gw, seguro = router(red)
        res = {'ip': ip, 'red': str(red), 'router': gw, 'routerSeguro': seguro, 'f': int(time.time() * 1000)}
        res['wifi'] = wifi_info()
        E.update(fase='Midiendo la conexión', pct=6)
        res['pr'] = ping(gw)
        E['pct'] = 12
        res['pi'] = ping('1.1.1.1')
        res['dns'], res['web'] = dns(), web()
        E['pct'] = 100 if modo == 'internet' else 18
        if modo == 'todo':
            alc = red
            if red.prefixlen < 23:  # redes muy grandes: solo el tramo del teléfono
                alc = ipaddress.ip_network(ip + '/24', strict=False)
                res['parcial'] = str(alc)
            E['fase'] = 'Buscando equipos'
            x1 = nmap(['-sn', '-PS22,53,80,139,443,445,554,3389,8080,9100,62078', str(alc)], 18, 45, 300)
            vivos = [i for i in re.findall(r'<address addr="([\d.]+)" addrtype="ipv4"/>', x1)]
            res['equipos'] = x1
            if vivos:
                E['fase'] = 'Revisando %d equipos' % len(vivos)
                res['nombres'] = nombres(vivos)
                res['puertos'] = nmap(['-Pn', '-sT', '-sV', '--version-light', '--open', '--host-timeout', '120s', '-p', PUERTOS] + vivos, 45, 80 if deep else 99, 1500)
                if deep and E['activo']:
                    E['fase'] = 'Revisión profunda de vulnerabilidades'
                    res['vulnxml'] = nmap(['-Pn', '-sT', '-sV', '--script', DEEP, '--host-timeout', '180s', '--script-timeout', '120s'] + vivos[:40], 80, 99, 3000)
        E.update(res=res, fase='Listo', pct=100)
    except Aviso as e:
        E['error'] = str(e)
    except Exception as e:
        E['error'] = 'Falló el ayudante: %s' % str(e)[:160]
    finally:
        E['activo'] = False
        suelta = shutil.which('termux-wake-unlock')
        if suelta:
            subprocess.run([suelta], timeout=5, check=False)


# ---------- Vista desde afuera ----------
MARCA = os.environ.get('MALETIN_MARCA') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'afuera.json')
VIGENCIA = 3 * 3600
AFUERA = ('21-23,25,69,80,81,88,110,111,135,139,143,161,389,443,445,554,993,995,1433,1723,1883,2323,2375,3000,3306,3389,'
          '5000,5001,5060,5432,5555,5900,5985,6379,7547,8000,8008,8080,8081,8088,8291,8443,8728,8888,9000,9100,9200,10000,27017,34567,37777')
COMPARTIDA = ipaddress.ip_network('100.64.0.0/10')


def ip_publica():
    for u in ('https://api.ipify.org', 'https://checkip.amazonaws.com', 'https://ipv4.icanhazip.com'):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Maletin'}), timeout=6) as r:
                d = ipaddress.IPv4Address(r.read(64).decode().strip())
        except (OSError, ValueError):
            continue
        if d.is_global:
            return str(d)
    raise Aviso('No pude saber la dirección de internet. Comprueba que haya conexión.')


def saltos(red):
    """Mira los primeros saltos: 100.64/10 es una dirección compartida del proveedor; otra privada, una red intermedia."""
    comp = duda = False
    for n in (2, 3, 4):
        try:
            t = subprocess.run([prog('ping'), '-n', '-c', '1', '-t', str(n), '-W', '2', '1.1.1.1'], capture_output=True, text=True, timeout=5).stdout
        except subprocess.TimeoutExpired:
            continue
        r = re.search(r'From (?:\S+ \()?(\d+\.\d+\.\d+\.\d+)', t)
        if not r:
            continue
        d = ipaddress.ip_address(r[1])
        comp = comp or d in COMPARTIDA
        duda = duda or (any(d in p for p in PRIVADAS) and d not in red)
    return comp, duda


def marcar():
    _, red = interfaz()  # exige estar en un WiFi privado
    ip = ip_publica()
    comp, duda = saltos(red)
    m = {'ip': ip, 'cgnat': comp, 'duda': duda, 'f': int(time.time() * 1000)}
    with open(MARCA, 'w') as h:
        json.dump(m, h)
    return m


def marca_lista():
    """Entrega la dirección guardada solo si es reciente, no es compartida y el teléfono ya está fuera de esa red."""
    try:
        with open(MARCA) as h:
            m = json.load(h)
        d = ipaddress.IPv4Address(m['ip'])
    except (OSError, ValueError, KeyError, TypeError):
        raise Aviso('Primero toma la dirección conectado al WiFi del cliente.')
    if not 0 <= time.time() - m['f'] / 1000 < VIGENCIA:
        raise Aviso('La dirección se tomó hace más de 3 horas y pudo cambiar. Tómala de nuevo en el local.')
    if m.get('cgnat') or not d.is_global:
        raise Aviso('Esa dirección la comparten varios clientes del proveedor. No se revisa.')
    if ip_publica() == str(d):
        raise Aviso('Sigues en el WiFi del cliente. Apaga el WiFi y deja solo los datos del celular.')
    return str(d)


def desde_afuera(ip):
    despierto = shutil.which('termux-wake-lock')
    try:
        if despierto:
            subprocess.run([despierto], timeout=5, check=False)
        E.update(fase='Revisando desde internet', pct=5)
        x = nmap(['-Pn', '-sT', '-sV', '--version-light', '--open', '--host-timeout', '280s', '-p', AFUERA, ip], 5, 99, 330)
        # Si se acabó el tiempo no hay resultado: decir "sin puertos" sería falso
        if 'timedout="true"' in x:
            raise Aviso('La conexión está muy lenta y no se alcanzó a revisar. Prueba con mejor señal.')
        E.update(res={'afuera': x, 'ip': ip, 'f': int(time.time() * 1000)}, fase='Listo', pct=100)
    except Aviso as e:
        E['error'] = str(e)
    except Exception as e:
        E['error'] = 'Falló el ayudante: %s' % str(e)[:160]
    finally:
        E['activo'] = False
        suelta = shutil.which('termux-wake-unlock')
        if suelta:
            subprocess.run([suelta], timeout=5, check=False)


class H(BaseHTTPRequestHandler):
    server_version = 'Maletin'
    sys_version = ''
    timeout = 30

    def log_message(self, *a):
        pass

    def permitido(self):
        # Origen exacto y dirección local: ninguna otra página puede usar el ayudante
        return self.headers.get('Origin') in ORIGENES and self.headers.get('Host') in ('127.0.0.1:%d' % PUERTO, 'localhost:%d' % PUERTO)

    def responde(self, cod, o=None):
        b = json.dumps(o, ensure_ascii=False).encode() if o is not None else b''
        self.send_response(cod)
        if self.permitido():
            self.send_header('Access-Control-Allow-Origin', self.headers['Origin'])
            self.send_header('Vary', 'Origin')
            self.send_header('Access-Control-Allow-Headers', 'X-Maletin')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST')
            self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_OPTIONS(self):
        self.responde(204 if self.permitido() else 403)

    def do_GET(self):
        if not self.permitido():
            return self.responde(403, {'error': 'origen'})
        if self.path == '/hola':
            try:
                ip, red = interfaz()
                r = {'ip': ip, 'red': str(red)}
            except Aviso as e:
                r = {'aviso': str(e)}
            return self.responde(200, {'v': VERSION, **r})
        if self.path == '/estado':
            return self.responde(200, E)
        if self.path == '/perimetro':
            return self.responde(200, {'v': VERSION, **ver_redes()})
        if self.path == '/perimetro/listo':  # respuesta inmediata mientras se espera
            return self.responde(200, {'v': VERSION, **(reciente(150) or {'espera': VIGILA > time.time()})})
        self.responde(404, {'error': 'ruta'})

    def do_POST(self):
        if not self.permitido() or self.headers.get('X-Maletin') != '1':
            return self.responde(403, {'error': 'origen'})
        ruta = self.path.split('?', 1)[0]
        if ruta in ('/todo', '/internet'):
            deep = 'deep=1' in self.path
            with candado:
                if E['activo']:
                    return self.responde(409, {'error': 'Ya hay una revisión en marcha.', 'id': E['id']})
                E.update(id=int(time.time() * 1000), activo=True, fase='Empezando', pct=0, error='', res=None)
                threading.Thread(target=trabajo, args=(ruta[1:], deep), daemon=True).start()
            return self.responde(200, {'id': E['id']})
        if ruta == '/afuera/marcar':
            try:
                return self.responde(200, marcar())
            except Aviso as e:
                return self.responde(200, {'error': str(e)})
        if ruta == '/afuera/revisar':
            try:
                ip = marca_lista()
            except Aviso as e:
                return self.responde(200, {'error': str(e)})
            with candado:
                if E['activo']:
                    return self.responde(409, {'error': 'Ya hay una revisión en marcha.'})
                E.update(id=int(time.time() * 1000), activo=True, fase='Empezando', pct=0, error='', res=None)
                threading.Thread(target=desde_afuera, args=(ip,), daemon=True).start()
            return self.responde(200, {'id': E['id'], 'ip': ip})
        if ruta == '/olvidar':  # la app ya guardó el resultado cifrado
            if not E['activo']:
                E.update(res=None)
            return self.responde(200, {})
        if ruta == '/detener':
            E['activo'] = False
            if proc:
                matar(proc)
            return self.responde(200, {})
        self.responde(404, {'error': 'ruta'})


if __name__ == '__main__':
    try:
        srv = ThreadingHTTPServer(('127.0.0.1', PUERTO), H)
        vigilar(40)  # recien encendido Termux suele estar en pantalla: buen momento para leer las redes
        srv.serve_forever()
    except OSError:
        sys.exit(0)  # ya estaba encendido
