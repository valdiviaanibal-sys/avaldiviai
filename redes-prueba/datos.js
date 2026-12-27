// Contenido de la app: guías por problema, comandos y puertos que conviene revisar.
// En los comandos, {obj} = IP o rango, {dom} = dominio, {pto} = puerto.
const GUIAS = {
  sininternet: { t: 'Sin internet', i: 'M2 9a15 15 0 0 1 20 0M6 13a9 9 0 0 1 9-2M12 19h.01M3 3l18 18',
    tel: ['¿Falla en todos los equipos o solo en uno?', '¿Qué luces muestra el módem o ONT? ¿Hay alguna roja o apagada?', '¿Hubo corte de luz, trabajos o cambios de cables hoy?', 'Pide apagar módem y router 30 segundos y encender primero el módem'],
    ter: [['Revisa si el equipo tiene IP. Una 169.254.x.x indica que no recibió DHCP', 'ip'], ['Haz ping al router del cliente', 'pinggw'], ['Haz ping a una IP pública para separar red y DNS', 'pingpub'], ['Si la IP responde pero las páginas no abren, prueba el DNS', 'dns'], ['Conecta el notebook directo al módem para descartar el router'], ['Si falla directo al módem, llama al proveedor y anota el número de reclamo']] },
  lento: { t: 'Internet lento', i: 'M12 13l4-4M4.5 18a9 9 0 1 1 15 0',
    tel: ['¿Lento todo el día o a ciertas horas?', '¿Por cable también, o solo por WiFi?', '¿Qué velocidad tiene contratada?', '¿Hay respaldos, cámaras o descargas funcionando?'],
    ter: [['Mide por cable, con un solo equipo conectado al router'], ['Busca pérdida de paquetes en el camino', 'ruta2'], ['Mide la red interna para separarla del proveedor', 'iperfc'], ['Revisa si los puertos del switch negociaron a 100 Mb/s', 'ciscoest'], ['Revisa la señal y el canal WiFi', 'wifi'], ['Busca el equipo que más consume en el router', 'mktorch']] },
  wifi: { t: 'WiFi falla', i: 'M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 19.5h.01',
    tel: ['¿No aparece la red, pide clave o se corta?', '¿Falla en todo el local o en un sector?', '¿Cuántas personas se conectan a la vez?', '¿Cambiaron la clave o el router hace poco?'],
    ter: [['Mide la señal en el lugar de la falla. Bajo -70 dBm ya es débil', 'wifi'], ['Mira qué canales usan las redes vecinas', 'wificanal'], ['En 2,4 GHz usa solo los canales 1, 6 u 11, con ancho de 20 MHz'], ['Revisa si quedan direcciones libres en el DHCP', 'mkdhcp'], ['Genera el historial de desconexiones en Windows', 'wlanrep'], ['Evalúa mover el punto de acceso o agregar otro por cable']] },
  equipo: { t: 'Un equipo no conecta', i: 'M4 5h16v11H4zM9 20h6M12 16v4M9 8l6 5M15 8l-6 5',
    tel: ['¿Los demás equipos funcionan?', '¿Está por cable o por WiFi?', '¿La luz del puerto de red está encendida?', '¿Lo reiniciaron? ¿Se instaló algo nuevo?'],
    ter: [['Prueba con otro cable y otro puerto del switch'], ['Revisa IP, puerta de enlace y DNS', 'ip'], ['Pide una dirección nueva', 'renovar'], ['Busca si otro equipo usa la misma IP', 'arp'], ['Revisa la VLAN del puerto', 'ciscovlan'], ['Si nada cambia, reinicia la pila de red (requiere reiniciar)', 'winsock']] },
  camaras: { t: 'Cámaras o DVR', i: 'M3 7h12v10H3zM15 11l6-3v8l-6-3',
    tel: ['¿Se ven dentro del local, o tampoco ahí?', '¿Falla una cámara o todas?', '¿Cambiaron el router o el proveedor?', '¿El grabador enciende y muestra la hora correcta?'],
    ter: [['Busca las cámaras en la red', 'nmred'], ['Revisa si el switch les entrega energía PoE', 'ciscopoe'], ['Comprueba el puerto de video (554) de la cámara', 'nmpto'], ['Confirma que no usan la clave de fábrica'], ['Si están abiertas a internet, cambia ese acceso por una VPN'], ['Ponles IP fija o reserva DHCP para que no cambien']] },
  impresora: { t: 'Impresora de red', i: 'M7 8V3h10v5M5 8h14v8H5zM8 13h8v8H8z',
    tel: ['¿Nadie puede imprimir, o solo una persona?', '¿Qué dice la pantalla de la impresora?', '¿Cambiaron el router o la clave WiFi?', '¿Puede imprimir una página de configuración?'],
    ter: [['Compara la IP de la impresora con la configurada en el PC'], ['Haz ping a la impresora', 'ping'], ['Comprueba el puerto de impresión (9100)', 'puerto'], ['Reserva su IP en el DHCP para que no vuelva a cambiar', 'mkdhcp'], ['Borra los trabajos detenidos en la cola del PC'], ['Imprime una página de prueba desde cada equipo afectado']] }
};

// w = Windows, l = Linux, m = celular con Termux (m: 0 = no funciona ahí). Si solo hay c, es igual en todos.
// dm = aclaración solo para el celular. web = enlace para abrir en el navegador.
const COMANDOS = [
  ['Escanear con Nmap', [
    { id: 'nmred', m: 'nmap -sn -PS22,80,443,445,554,8080,9100 {obj} -oX ~/storage/downloads/equipos.xml', dm: 'Desde el celular algunos equipos pueden no aparecer, y no se ve el fabricante.', t: 'Ver qué hay conectado', c: 'nmap -sn {obj} -oX equipos.xml', d: 'Lista los equipos encendidos, sin revisar puertos. Con permisos de administrador también muestra el fabricante.', n: 1 },
    { id: 'nmsv', t: 'Puertos y programas de un equipo', c: 'nmap -sV {obj} -oX puertos.xml', d: 'Revisa los 1.000 puertos más usados y qué programa responde en cada uno.', n: 1 },
    { id: 'nmrap', t: 'Revisión rápida', c: 'nmap -F {obj} -oX rapido.xml', d: 'Solo los 100 puertos más comunes. Sirve para una primera mirada.', n: 1 },
    { id: 'nmpto', t: 'Un puerto en toda la red', c: 'nmap -p {pto} --open {obj} -oX puerto.xml', d: 'Muestra solo los equipos que tienen ese puerto abierto.', n: 1 },
    { id: 'nmtodo', t: 'Todos los puertos de un equipo', c: 'nmap -p- -T4 {obj} -oX todos.xml', d: 'Revisa los 65.535 puertos TCP. Puede tardar varios minutos por equipo.', n: 1 },
    { id: 'nmudp', m: 0, t: 'Puertos UDP comunes', c: 'sudo nmap -sU --top-ports 20 {obj} -oX udp.xml', d: 'DNS, DHCP, SNMP y otros. Es lento. En Windows, abre la consola como administrador y quita "sudo".', n: 1 },
    { id: 'nmso', m: 0, t: 'Adivinar el sistema operativo', c: 'sudo nmap -O {obj} -oX sistema.xml', d: 'El resultado es una estimación, no una certeza.', n: 1 },
    { id: 'nmtls', t: 'Revisar certificado y cifrado web', c: 'nmap -p 443 --script ssl-cert,ssl-enum-ciphers {obj} -oX tls.xml', d: 'Muestra el vencimiento del certificado y los cifrados aceptados.', n: 1 },
    { id: 'nmsmb', t: 'Buscar SMB antiguo', c: 'nmap -p 445 --script smb-protocols {obj} -oX smb.xml', d: 'Detecta equipos que aún aceptan SMBv1 (NT LM 0.12), que conviene desactivar.', n: 1 },
    { id: 'nmdhcp', m: 0, t: 'Buscar servidores DHCP', c: 'sudo nmap --script broadcast-dhcp-discover', d: 'Muestra una respuesta DHCP y qué servidor la dio. Sirve para sospechar de un router mal conectado.', n: 1 }
  ]],
  ['Conexión básica', [
    { id: 'ip', m: 'ifconfig', dm: 'Android oculta parte de los datos. El router y el DNS se ven en Ajustes, WiFi, en los detalles de la red.', t: 'Ver la configuración de red', w: 'ipconfig /all', l: 'ip a && ip route', d: 'IP, máscara, puerta de enlace y DNS.' },
    { id: 'pinggw', m: 'ping -c 10 {obj}', t: 'Ping al router', w: 'ping -n 10 {obj}', l: 'ping -c 10 {obj}', d: 'Escribe arriba la IP del router. Si hay pérdida aquí, el problema es interno.', u: 1 },
    { id: 'pingpub', m: 'ping -c 10 1.1.1.1', t: 'Ping a internet', w: 'ping -n 10 1.1.1.1', l: 'ping -c 10 1.1.1.1', d: 'Si responde, hay salida a internet aunque las páginas no abran.' },
    { id: 'ping', m: 'ping -c 4 {obj}', t: 'Ping a un equipo', w: 'ping {obj}', l: 'ping -c 4 {obj}', d: 'Algunos equipos bloquean el ping: que no responda no prueba que esté apagado.', u: 1 },
    { id: 'ruta', m: 'traceroute -n {dom}', t: 'Ver el camino', w: 'tracert -d {dom}', l: 'traceroute -n {dom}', d: 'Muestra cada salto hasta el destino.' },
    { id: 'ruta2', m: 0, t: 'Buscar pérdida en el camino', w: 'pathping -n {dom}', l: 'mtr -rwn -c 50 {dom}', d: 'Tarda unos minutos. Importa la pérdida que sigue hasta el último salto.' },
    { id: 'renovar', m: 0, t: 'Pedir una IP nueva', w: 'ipconfig /release && ipconfig /renew', l: 'sudo dhclient -r && sudo dhclient', d: 'Corta la conexión unos segundos. No lo uses si estás conectado a distancia.', x: 1 },
    { id: 'arp', m: 0, t: 'Ver IP y MAC vecinas', w: 'arp -a', l: 'ip neigh', d: 'Ayuda a encontrar direcciones repetidas.' },
    { id: 'puerto', m: 'nc -zv {obj} {pto}', t: 'Probar un puerto', w: 'powershell Test-NetConnection {obj} -Port {pto}', l: 'nc -zv {obj} {pto}', d: 'Dice si un servicio está respondiendo.', u: 1 },
    { id: 'conex', m: 0, t: 'Ver conexiones del equipo', w: 'netstat -ano', l: 'ss -tulpn', d: 'Puertos en uso y el proceso que los ocupa.' },
    { id: 'mtu', m: 0, t: 'Probar el MTU', w: 'ping -f -l 1472 {dom}', l: 'ping -M do -s 1472 {dom}', d: 'Si pide fragmentar, baja el número hasta que responda y suma 28.' },
    { id: 'winsock', m: 0, t: 'Reiniciar la red de Windows', w: 'netsh winsock reset && netsh int ip reset', d: 'Como administrador. Borra las IP fijas: anótalas antes. Requiere reiniciar.', x: 1 }
  ]],
  ['DNS', [
    { id: 'dns', m: 'dig {dom} +short', dm: 'Termux trae su propio DNS. Para probar el del cliente, agrega @ y la IP del router al final.', t: 'Consultar un dominio', w: 'nslookup {dom}', l: 'dig {dom} +short', d: 'En el notebook usa el DNS configurado.' },
    { id: 'dns2', t: 'Comparar con otro DNS', c: 'nslookup {dom} 1.1.1.1', d: 'Si aquí funciona y con el DNS local no, falla el DNS del cliente.' },
    { id: 'mx', m: 'dig {dom} MX +short', t: 'Ver los servidores de correo', w: 'nslookup -type=mx {dom}', l: 'dig {dom} MX +short', d: 'Útil cuando el correo no llega.' },
    { id: 'flush', m: 0, t: 'Borrar la caché DNS', w: 'ipconfig /flushdns', l: 'sudo resolvectl flush-caches', d: 'Después de cambiar un registro o el DNS.' }
  ]],
  ['Dominio del cliente', [
    { id: 'spf', t: 'Correo: revisar SPF', w: 'nslookup -type=txt {dom}', l: 'dig {dom} TXT +short', m: 'dig {dom} TXT +short', d: 'Busca una sola línea que empiece con v=spf1. Si falta, otros pueden enviar correos a su nombre con más facilidad.' },
    { id: 'dmarc', t: 'Correo: revisar DMARC', w: 'nslookup -type=txt _dmarc.{dom}', l: 'dig _dmarc.{dom} TXT +short', m: 'dig _dmarc.{dom} TXT +short', d: 'Debe responder v=DMARC1. Con p=none solo observa; con quarantine o reject protege.' },
    { id: 'ns', t: 'Quién administra el DNS', w: 'nslookup -type=ns {dom}', l: 'dig {dom} NS +short', m: 'dig {dom} NS +short', d: 'Sirve para saber en qué panel hay que hacer los cambios.' },
    { id: 'whois', t: 'Vencimiento del dominio', l: 'whois {dom}', m: 'whois {dom}', d: 'Muestra la fecha de vencimiento y dónde está registrado. Avisa al cliente con tiempo.' },
    { id: 'cert', t: 'Vencimiento del certificado web', l: 'openssl s_client -connect {dom}:443 -servername {dom} </dev/null 2>/dev/null | openssl x509 -noout -issuer -dates', m: 'openssl s_client -connect {dom}:443 -servername {dom} </dev/null 2>/dev/null | openssl x509 -noout -issuer -dates', d: 'La línea notAfter es la fecha en que deja de servir.' },
    { id: 'cab', t: 'Respuesta del sitio web', w: 'curl.exe -sIL https://{dom}', l: 'curl -sIL https://{dom}', m: 'curl -sIL https://{dom}', d: 'Muestra redirecciones, el servidor y si obliga a usar HTTPS (strict-transport-security).' },
    { id: 'crt', t: 'Subdominios con certificado', web: 'https://crt.sh/?q={dom}', d: 'Lista pública de certificados emitidos. Ayuda a encontrar sitios olvidados del cliente. Tarda en cargar.' }
  ]],
  ['WiFi y velocidad', [
    { id: 'wifi', m: 'termux-wifi-connectioninfo', dm: 'Necesita la app Termux:API y el permiso de ubicación. Mira "rssi": bajo -70 es débil.', t: 'Ver señal y canal', w: 'netsh wlan show interfaces', l: 'nmcli dev wifi list', d: 'Windows muestra la señal en porcentaje.' },
    { id: 'wificanal', m: 'termux-wifi-scaninfo', dm: 'Necesita la app Termux:API y el permiso de ubicación encendido.', t: 'Ver redes vecinas y canales', w: 'netsh wlan show networks mode=bssid', l: 'nmcli -f SSID,CHAN,SIGNAL dev wifi list', d: 'Para elegir el canal menos ocupado.' },
    { id: 'wlanrep', m: 0, t: 'Historial de desconexiones', w: 'netsh wlan show wlanreport', d: 'Como administrador. Crea un informe con los cortes de los últimos 3 días.' },
    { id: 'iperfs', t: 'Medir la red interna: equipo 1', c: 'iperf3 -s', d: 'Déjalo abierto en un equipo conectado por cable.' },
    { id: 'iperfc', t: 'Medir la red interna: equipo 2', c: 'iperf3 -c {obj}', d: 'Escribe arriba la IP del equipo 1.', u: 1 }
  ]],
  ['Switch y router Cisco', [
    { id: 'ciscoest', t: 'Estado de los puertos', c: 'show interfaces status', d: 'Conectado o no, VLAN, velocidad y dúplex.' },
    { id: 'ciscoip', t: 'Resumen de interfaces', c: 'show ip interface brief', d: 'IP y estado de cada interfaz.' },
    { id: 'ciscomac', t: 'Encontrar un equipo por su MAC', c: 'show mac address-table', d: 'Dice en qué puerto está cada equipo.' },
    { id: 'ciscovlan', t: 'Ver las VLAN', c: 'show vlan brief', d: 'Qué puertos pertenecen a cada VLAN.' },
    { id: 'ciscopoe', t: 'Ver la energía PoE', c: 'show power inline', d: 'Consumo por puerto y potencia disponible.' },
    { id: 'ciscoerr', t: 'Buscar errores de cable', c: 'show interfaces counters errors', d: 'Si los errores suben, cambia el cable o el conector.' },
    { id: 'ciscoacc', t: 'Asignar un puerto a una VLAN', c: 'configure terminal\ninterface GigabitEthernet0/1\nswitchport mode access\nswitchport access vlan 10\nend', d: 'Cambia el puerto y la VLAN del ejemplo. El cambio es inmediato, pero se pierde al reiniciar si no lo guardas.', x: 1 },
    { id: 'ciscowr', t: 'Guardar la configuración', c: 'copy running-config startup-config', d: 'Hazlo solo después de comprobar que todo funciona.', x: 1 }
  ]],
  ['MikroTik', [
    { id: 'mkexp', t: 'Respaldar antes de tocar', c: '/export file=antes\n/system backup save name=antes', d: 'Descarga los dos archivos desde Files antes de cambiar algo.' },
    { id: 'mkdhcp', t: 'Ver equipos del DHCP', c: '/ip dhcp-server lease print', d: 'IP, MAC y nombre de cada equipo.' },
    { id: 'mkip', t: 'Ver direcciones', c: '/ip address print', d: 'IP de cada interfaz.' },
    { id: 'mkint', t: 'Ver tráfico por interfaz', c: '/interface print stats', d: 'Paquetes y errores acumulados.' },
    { id: 'mktorch', t: 'Ver quién consume', c: '/tool torch interface=bridge src-address=0.0.0.0/0', d: 'Cambia "bridge" por la interfaz interna del cliente.' },
    { id: 'mkvec', t: 'Ver equipos vecinos', c: '/ip neighbor print', d: 'Otros routers y switches detectados.' },
    { id: 'mklog', t: 'Ver el registro', c: '/log print', d: 'Cortes, reinicios e intentos de acceso.' }
  ]]
];

// Nivel: 3 = alta, 2 = media, 1 = baja. Un puerto abierto no es una falla por sí solo.
const RIESGOS = {
  21: [2, 'FTP', 'Envía usuario y clave sin cifrar.', 'Cambiar a SFTP o cerrarlo si no se usa.'],
  23: [3, 'Telnet', 'Administración remota sin cifrar.', 'Desactivar y usar SSH.'],
  69: [2, 'TFTP', 'Transfiere archivos sin pedir clave.', 'Cerrarlo cuando no se use.'],
  80: [1, 'Web sin cifrar', 'Lo que se escribe viaja sin cifrar.', 'Usar HTTPS, sobre todo en paneles de administración.'],
  139: [2, 'NetBIOS', 'Compartición de archivos antigua.', 'Desactivar si no hay equipos antiguos que la necesiten.'],
  161: [2, 'SNMP', 'Puede entregar datos de la red si usa la clave "public".', 'Usar SNMPv3 o limitar quién consulta.'],
  445: [2, 'Archivos compartidos (SMB)', 'Normal en la red interna; peligroso si se ve desde internet.', 'Desactivar SMBv1 y no exponerlo a internet.'],
  512: [3, 'rexec', 'Acceso remoto antiguo sin cifrar.', 'Desactivar.'],
  513: [3, 'rlogin', 'Acceso remoto antiguo sin cifrar.', 'Desactivar.'],
  514: [3, 'rsh', 'Acceso remoto antiguo sin cifrar.', 'Desactivar.'],
  554: [1, 'Video de cámara (RTSP)', 'Permite ver la cámara si la clave es débil.', 'Cambiar la clave de fábrica y separar las cámaras en otra red.'],
  1433: [2, 'SQL Server', 'Base de datos visible en la red.', 'Permitir solo a los equipos que la usan.'],
  1900: [1, 'UPnP', 'Puede abrir puertos sin avisar.', 'Desactivar UPnP en el router.'],
  2323: [3, 'Telnet alternativo', 'Administración remota sin cifrar.', 'Desactivar.'],
  2375: [3, 'Docker sin protección', 'Permite controlar el servidor completo.', 'Cerrarlo o exigir TLS.'],
  3306: [2, 'MySQL', 'Base de datos visible en la red.', 'Permitir solo a los equipos que la usan.'],
  3389: [2, 'Escritorio remoto (RDP)', 'Blanco frecuente de ataques de clave si se ve desde internet.', 'Dejarlo solo detrás de una VPN y con doble verificación.'],
  5432: [2, 'PostgreSQL', 'Base de datos visible en la red.', 'Permitir solo a los equipos que la usan.'],
  5900: [3, 'VNC', 'Control remoto que suele tener claves débiles.', 'Cerrarlo o dejarlo detrás de una VPN.'],
  6379: [3, 'Redis', 'Suele funcionar sin clave.', 'Limitarlo al propio servidor y ponerle clave.'],
  7547: [2, 'TR-069', 'Administración remota del proveedor.', 'Confirmar con el proveedor que esté limitada.'],
  8080: [1, 'Web alternativa', 'Suele ser un panel de administración sin cifrar.', 'Revisar qué es y limitar el acceso.'],
  8291: [2, 'Winbox (MikroTik)', 'Administración del router.', 'Permitir solo desde equipos de administración.'],
  9200: [3, 'Elasticsearch', 'Puede entregar datos sin pedir clave.', 'Activar claves y limitar el acceso.'],
  27017: [3, 'MongoDB', 'Puede entregar datos sin pedir clave.', 'Activar claves y limitar el acceso.']
};
