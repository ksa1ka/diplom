import fs from 'fs'
import path from 'path'
import { Client } from 'ssh2'

const host = process.env.SSH_HOST || '89.191.234.25'
const password = process.env.SSH_PASSWORD
const username = process.env.SSH_USER || 'root'
const remoteRoot = process.env.REMOTE_ROOT || '/var/www/tour'
const localDist = path.resolve('frontend/dist')

if (!password) {
  console.error('Set SSH_PASSWORD environment variable')
  process.exit(1)
}

function exec(conn, cmd) {
  return new Promise((resolve, reject) => {
    conn.exec(cmd, (err, stream) => {
      if (err) return reject(err)
      let stdout = ''
      let stderr = ''
      stream.on('data', (d) => {
        stdout += d
        process.stdout.write(d)
      })
      stream.stderr.on('data', (d) => {
        stderr += d
        process.stderr.write(d)
      })
      stream.on('close', (code) => {
        if (code === 0) resolve(stdout)
        else reject(new Error(stderr || `exit ${code}`))
      })
    })
  })
}

function uploadDir(sftp, localDir, remoteDir) {
  const entries = fs.readdirSync(localDir, { withFileTypes: true })
  return Promise.all(
    entries.map(async (entry) => {
      const localPath = path.join(localDir, entry.name)
      const remotePath = `${remoteDir}/${entry.name}`
      if (entry.isDirectory()) {
        await new Promise((resolve, reject) => {
          sftp.mkdir(remotePath, (err) => {
            if (err && err.code !== 4) return reject(err)
            resolve()
          })
        })
        await uploadDir(sftp, localPath, remotePath)
      } else {
        await new Promise((resolve, reject) => {
          const rs = fs.createReadStream(localPath)
          const ws = sftp.createWriteStream(remotePath)
          ws.on('close', resolve)
          ws.on('error', reject)
          rs.on('error', reject)
          rs.pipe(ws)
        })
      }
    }),
  )
}

const conn = new Client()
conn
  .on('ready', async () => {
    try {
      console.log(`Deploying ${localDist} -> ${remoteRoot}/frontend/dist`)
      await exec(conn, `mkdir -p ${remoteRoot}/frontend/dist/assets`)
      await new Promise((resolve, reject) => {
        conn.sftp(async (err, sftp) => {
          if (err) return reject(err)
          try {
            await uploadDir(sftp, localDist, `${remoteRoot}/frontend/dist`)
            resolve()
          } catch (e) {
            reject(e)
          }
        })
      })
      await exec(conn, `nginx -t && systemctl reload nginx`)
      console.log('Frontend deployed successfully')
      conn.end()
    } catch (e) {
      console.error(e.message)
      conn.end()
      process.exit(1)
    }
  })
  .on('error', (e) => {
    console.error(e.message)
    process.exit(1)
  })
  .connect({ host, port: 22, username, password, readyTimeout: 20000 })
