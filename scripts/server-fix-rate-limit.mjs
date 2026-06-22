import { Client } from 'ssh2'

const password = process.env.SSH_PASSWORD
const cmd = `
set -e
cd /var/www/tour/backend
if grep -q '^RATE_LIMIT_API_MAX=' .env; then
  sed -i 's/^RATE_LIMIT_API_MAX=.*/RATE_LIMIT_API_MAX=5000/' .env
else
  echo 'RATE_LIMIT_API_MAX=5000' >> .env
fi
grep RATE_LIMIT_API_MAX .env
systemctl restart tour-backend
sleep 2
systemctl is-active tour-backend
curl -sS -w 'public_after_restart:%{http_code}\\n' http://89.191.234.25:8080/api/tournaments -o /dev/null
`

const conn = new Client()
conn.on('ready', () => {
  conn.exec(cmd, (err, stream) => {
    if (err) throw err
    stream.on('data', (d) => process.stdout.write(d))
    stream.stderr.on('data', (d) => process.stderr.write(d))
    stream.on('close', () => conn.end())
  })
}).on('error', (e) => { console.error(e.message); process.exit(1) })
  .connect({ host: '89.191.234.25', port: 22, username: 'root', password, readyTimeout: 30000 })
