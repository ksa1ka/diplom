import { Client } from 'ssh2'

const password = process.env.SSH_PASSWORD
const cmd = `
echo '=== recent errors ==='
journalctl -u tour-backend --since '1 hour ago' --no-pager 2>/dev/null | tail -40
echo '=== db ping ==='
cd /var/www/tour/backend && node -e "import('@prisma/client').then(async({PrismaClient})=>{const p=new PrismaClient();try{const n=await p.tournament.count();console.log('tournaments',n)}catch(e){console.error('db_err',e.message)}finally{await p.$disconnect()}})" 2>&1
echo '=== fantasy endpoint ==='
curl -sS -w '\\nstatus:%{http_code}\\n' http://127.0.0.1:8080/api/tournaments/cmpktgn3f000ijz275hf31r81/fantasy/board | tail -5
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
