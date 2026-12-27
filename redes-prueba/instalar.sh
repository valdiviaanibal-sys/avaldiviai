#!/data/data/com.termux/files/usr/bin/bash
# Instala el ayudante de Maletín de Redes en Termux. Se puede ejecutar de nuevo para actualizarlo.
instalar() {
  set -e
  case "$PREFIX" in *com.termux*) ;; *) echo "Pega esta línea dentro de Termux."; return 1 ;; esac
  local URL="https://avaldiviai.cl/redes-prueba" DIR="$HOME/.maletin" OPC="-y -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold"
  export DEBIAN_FRONTEND=noninteractive
  echo; echo "Maletín de Redes: instalando. Puede tardar unos minutos."; echo
  apt-get update </dev/null || { echo; echo "No se pudo descargar. Revisa tu conexión a internet y pega la línea otra vez."; return 1; }
  apt-get $OPC full-upgrade </dev/null
  apt-get $OPC install python nmap curl </dev/null
  apt-get $OPC install dnsutils traceroute whois net-tools netcat-openbsd openssl-tool iperf3 termux-api </dev/null || echo "Faltó una herramienta opcional. El botón funciona igual."
  mkdir -p "$DIR" "$HOME/.termux/boot"
  curl -fsSL "$URL/maletin.py" -o "$DIR/nuevo.py"
  python -m py_compile "$DIR/nuevo.py"
  mv "$DIR/nuevo.py" "$DIR/maletin.py"
  cat > "$DIR/encender.sh" <<'F'
#!/data/data/com.termux/files/usr/bin/bash
pgrep -f "$HOME/.maletin/maletin.py" >/dev/null || { nohup python "$HOME/.maletin/maletin.py" >/dev/null 2>&1 </dev/null & disown; }
F
  chmod +x "$DIR/encender.sh"
  # Se enciende solo al abrir Termux (y al prender el teléfono si está Termux:Boot)
  cp "$DIR/encender.sh" "$HOME/.termux/boot/maletin.sh"
  touch "$HOME/.bashrc"
  grep -q '.maletin/encender.sh' "$HOME/.bashrc" || printf '\n[ -x "$HOME/.maletin/encender.sh" ] && "$HOME/.maletin/encender.sh" && echo "Maletín encendido. Vuelve a la app."\n' >> "$HOME/.bashrc"
  pkill -f "$DIR/maletin.py" 2>/dev/null || true
  sleep 1
  "$DIR/encender.sh"
  sleep 2
  if pgrep -f "$DIR/maletin.py" >/dev/null; then echo; echo "LISTO. Vuelve a la app Maletín de Redes."; echo; else echo "No se encendió. Manda una captura de esta pantalla."; return 1; fi
}
( instalar ); [ $? = 0 ] || echo "La instalación no terminó. Manda una captura de esta pantalla."
