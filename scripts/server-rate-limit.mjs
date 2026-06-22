import { Client } from 'ssh2'

const password = process.env.SSH_PASSWORD
const cmd = `
grep TRUST_PROXY /var/www/tour/backend/.env
grep RATE_LIMIT /var/www/tour/backend/.env
echo '=== rate limit test ==='
curl -sS http://127.0.0.1:4000/api/tournaments -w ' local:%{http_code}\\n' -o /dev/null
curl -sS http://89.191.234.25:8080/api/tournaments -w ' public:%{http_code}\\n' -o /dev/null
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
  .connect({ host: '89.191.234.25', port: 22, username: 'root', password, readyTimeout: 20000 })
