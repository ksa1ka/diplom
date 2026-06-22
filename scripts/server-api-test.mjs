import { Client } from 'ssh2'

const password = process.env.SSH_PASSWORD
const cmd = `
echo '=== tournaments list ==='
curl -sS http://127.0.0.1:8080/api/tournaments | head -c 2000
echo
echo '=== health ==='
curl -sS -w '\\nstatus:%{http_code}\\n' http://127.0.0.1:8080/api/tournaments 2>&1 | tail -5
echo '=== first tournament detail ==='
ID=$(curl -sS http://127.0.0.1:4000/api/tournaments | node -e "let s='';process.stdin.on('data',d=>s+=d);process.stdin.on('end',()=>{try{const j=JSON.parse(s);console.log(j[0]?.id||j.data?.[0]?.id||'none')}catch(e){console.log('parse_err')}})")
echo "id=$ID"
if [ "$ID" != "none" ] && [ -n "$ID" ]; then
  curl -sS -w '\\nstatus:%{http_code}\\n' "http://127.0.0.1:8080/api/tournaments/$ID" | tail -20
fi
echo '=== CLIENT_ORIGIN ==='
grep CLIENT_ORIGIN /var/www/tour/backend/.env
echo '=== external port 80 api ==='
curl -sS -o /dev/null -w 'port80_api:%{http_code}\\n' http://127.0.0.1:80/api/tournaments
echo '=== tour backend version ==='
ls -la /var/www/tour/backend/dist/index.js
head -5 /var/www/tour/backend/package.json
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
