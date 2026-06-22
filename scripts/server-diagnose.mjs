import { Client } from 'ssh2'

const password = process.env.SSH_PASSWORD
if (!password) {
  console.error('Set SSH_PASSWORD')
  process.exit(1)
}

const cmd = `
echo '=== nginx ==='
cat /etc/nginx/sites-enabled/* 2>/dev/null || true
echo '=== backend service ==='
systemctl status tour-backend --no-pager 2>&1 | head -25 || true
echo '=== pm2 ==='
pm2 list 2>/dev/null || true
echo '=== ports ==='
ss -tlnp | grep -E '4000|4002|8080' || true
echo '=== api via nginx ==='
curl -sS -o /dev/null -w 'nginx_8080_api:%{http_code}\\n' http://127.0.0.1:8080/api/tournaments || true
echo '=== api direct 4000 ==='
curl -sS -o /dev/null -w 'direct_4000:%{http_code}\\n' http://127.0.0.1:4000/api/tournaments 2>/dev/null || true
echo '=== api direct 4002 ==='
curl -sS -o /dev/null -w 'direct_4002:%{http_code}\\n' http://127.0.0.1:4002/api/tournaments 2>/dev/null || true
echo '=== backend env ==='
cat /var/www/tour/backend/.env 2>/dev/null | sed 's/=.*/=*** /' || true
echo '=== backend journal ==='
journalctl -u tour-backend -n 30 --no-pager 2>/dev/null || true
`

const conn = new Client()
conn
  .on('ready', () => {
    conn.exec(cmd, (err, stream) => {
      if (err) throw err
      stream.on('data', (d) => process.stdout.write(d))
      stream.stderr.on('data', (d) => process.stderr.write(d))
      stream.on('close', () => conn.end())
    })
  })
  .on('error', (e) => {
    console.error(e.message)
    process.exit(1)
  })
  .connect({ host: '89.191.234.25', port: 22, username: 'root', password, readyTimeout: 20000 })
